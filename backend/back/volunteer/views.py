from django.http import JsonResponse, HttpResponseBadRequest, HttpResponseNotAllowed, HttpResponse
from django.views.decorators.http import require_GET, require_POST
from django.views.decorators.csrf import csrf_exempt
from django.db.models import F, Value as V, CharField
from .models import VolunteerHours
from django.db.models.functions import Concat
import json
import logging

import psycopg2
from psycopg2 import sql


logger = logging.getLogger(__name__)


@csrf_exempt
@require_POST
def verify_volunteer_log(request):
    """
    Accepts a POST request with JSON body containing:
      - "log_id": primary key of the VolunteerHours row to modify
      - "status": either "approved" or "rejected"

    Behaviour:
      - If status == "approved": set the model's verified field to TRUE for that row.
      - If status == "rejected": append the literal string "rejected " to the notes field for that row.

    This function uses psycopg2 to run parameterized SQL against the same database configured
    in Django settings.DATABASES['default'].
    """
    # Require JSON body
    if not request.content_type or "application/json" not in request.content_type:
        return HttpResponseBadRequest("Expected 'application/json' content type")

    try:
        payload = json.loads(request.body.decode("utf-8"))
    except (ValueError, json.JSONDecodeError):
        return HttpResponseBadRequest("Invalid JSON body")

    # Accept several possible key names for status for flexibility
    log_id = payload.get("log_id")
    status = payload.get("status") or payload.get("verification") or payload.get("verification_status")

    if log_id is None:
        return HttpResponseBadRequest("Missing required field: log_id")
    if not isinstance(log_id, int) and not (isinstance(log_id, str) and log_id.isdigit()):
        return HttpResponseBadRequest("log_id must be an integer or numeric string")
    # normalize to int
    log_id = int(log_id)

    if status is None:
        return HttpResponseBadRequest("Missing required field: status (approved or rejected)")
    status = str(status).strip().lower()
    if status not in ("approved", "rejected"):
        return HttpResponseBadRequest("status must be either 'approved' or 'rejected'")

    # Get table and column names from the model metadata (safe)
    table_name = VolunteerHours._meta.db_table
    pk_col = VolunteerHours._meta.pk.column
    # assume fields exist; using _meta.get_field to find actual column names
    try:
        notes_col = VolunteerHours._meta.get_field("notes").column
    except Exception:
        return HttpResponseBadRequest("VolunteerHours model does not have a 'notes' field")
    try:
        verified_col = VolunteerHours._meta.get_field("verified").column
    except Exception:
        return HttpResponseBadRequest("VolunteerHours model does not have a 'verified' field")

    # Build queries using psycopg2.sql to safely inject identifiers
    if status == "approved":
        query = sql.SQL(
            "UPDATE {table} SET {verified} = TRUE WHERE {pk} = %s"
        ).format(
            table=sql.Identifier(table_name),
            verified=sql.Identifier(verified_col),
            pk=sql.Identifier(pk_col),
        )
        params = (log_id,)
    else:  # rejected
        # append the exact string "rejected " to notes (with trailing space)
        query = sql.SQL(
            "UPDATE {table} SET {notes} = COALESCE({notes}, '') || %s WHERE {pk} = %s"
        ).format(
            table=sql.Identifier(table_name),
            notes=sql.Identifier(notes_col),
            pk=sql.Identifier(pk_col),
        )
        params = ("rejected ", log_id)

    # Connect to the database using settings.DATABASES['default']
    db_conf = settings.DATABASES.get("default") or {}
    conn = None
    try:
        conn = psycopg2.connect(
            dbname=db_conf.get("NAME"),
            user=db_conf.get("USER"),
            password=db_conf.get("PASSWORD"),
            host=db_conf.get("HOST") or None,
            port=db_conf.get("PORT") or None,
            # you can include additional options here if needed (sslmode, etc.)
        )
        with conn:
            with conn.cursor() as cur:
                cur.execute(query, params)
                rowcount = cur.rowcount

        if rowcount == 0:
            return JsonResponse({"success": False, "error": "No record updated (log_id not found)"}, status=404)

        return JsonResponse({"success": True, "updated_rows": rowcount})

    except psycopg2.Error as e:
        logger.exception("Database error while updating VolunteerHours")
        return JsonResponse({"success": False, "error": "database error", "detail": str(e)}, status=500)
    except Exception as e:
        logger.exception("Unexpected error in verify_volunteer_log")
        return JsonResponse({"success": False, "error": "unexpected error", "detail": str(e)}, status=500)
    finally:
        if conn:
            try:
                conn.close()
            except Exception:
                pass

@require_GET
def teacher_entries(request):
    """
    Returns volunteer hour entries with student info.
    Optional filter: ?status=pending|approved|rejected
      We’ll interpret: pending = verified=False
                       approved = verified=True and notes not like 'rejected' (simple demo)
                       rejected = verified=True and notes contains 'rejected'
    Adjust to your real status logic as needed.
    """
    status = (request.GET.get("status") or "all").lower()
    qs = (
        VolunteerHours.objects
        .select_related("student")
        .annotate(
            id_alias=F("log_id"),
            studentId=F("student__student_id"),
            studentName=Concat(
                F("student__first_name"),
                V(" "),
                F("student__last_name"),
                output_field=CharField()
            ),
            description=F("activity"),
        )
        .values(
            "id_alias",
            "studentId",
            "studentName",
            "organization",
            "description",
            "hours",
            "date",
            "notes",
            "verified",
        )
    )

    if status == "pending":
        qs = qs.filter(verified=False)
    elif status == "approved":
        qs = qs.filter(verified=True).exclude(notes__icontains="rejected")
    elif status == "rejected":
        qs = qs.filter(verified=True, notes__icontains="rejected")

    data = []
    for r in qs:
        data.append({
            "id": str(r["id_alias"]),
            "studentId": str(r["studentId"]),
            "studentName": r["studentName"],
            "organization": r["organization"] or "",
            "description": r["description"] or "",
            "hours": float(r["hours"]),
            "date": r["date"].isoformat(),
            "status": "approved" if r["verified"] and not (r["notes"] or "").lower().__contains__("rejected")
                      else ("rejected" if r["verified"] else "pending"),
            "notes": r["notes"] or "",
          })
    return JsonResponse({"entries": data}, status=200, safe=False)