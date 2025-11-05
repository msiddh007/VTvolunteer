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


@require_POST
@csrf_exempt  # remove this if you handle CSRF tokens properly from the frontend
def verify_volunteer_log(request):
    # Ensure JSON body
    if not request.content_type or "application/json" not in request.content_type:
        return HttpResponseBadRequest("Expected 'application/json' content type")

    try:
        payload = json.loads(request.body.decode("utf-8"))
    except (ValueError, json.JSONDecodeError):
        return HttpResponseBadRequest("Invalid JSON body")

    log_id = payload.get("log_id")
    status = payload.get("status") or payload.get("verification") or payload.get("verification_status")

    if log_id is None:
        return HttpResponseBadRequest("Missing required field: log_id")
    if not isinstance(log_id, int) and not (isinstance(log_id, str) and log_id.isdigit()):
        return HttpResponseBadRequest("log_id must be an integer or numeric string")
    log_id = int(log_id)

    if status is None:
        return HttpResponseBadRequest("Missing required field: status (approved or rejected)")
    status = str(status).strip().lower()
    if status not in ("approved", "rejected"):
        return HttpResponseBadRequest("status must be either 'approved' or 'rejected'")

    try:
        if status == "approved":
            updated = VolunteerHours.objects.filter(pk=log_id).update(verified=True)
        else:  # rejected
            # Use F to append without race conditions (NULL-safe via Coalesce in DB if needed)
            # If notes can be NULL, F('notes') + 'rejected ' may produce NULL behavior on some DBs;
            # Django will translate addition into SQL string concatenation for supported DB backends.
            # If you need to guard against NULL in notes, do a conditional update:
            obj = VolunteerHours.objects.filter(pk=log_id)
            # Preferred: perform DB-level concatenation using Coalesce via Func if needed.
            # Simpler: load, modify, save (safe for single-row edits):
            if obj.exists():
                vh = obj.first()
                vh.notes = (vh.notes or "") + "rejected "
                vh.save(update_fields=["notes"])
                updated = 1
            else:
                updated = 0

        if updated == 0:
            return JsonResponse({"success": False, "error": "No record updated (log_id not found)"}, status=404)

        return JsonResponse({"success": True, "updated_rows": updated})
    except Exception as e:
        # log exception in your real code; don't expose internal errors in production
        return JsonResponse({"success": False, "error": "unexpected error", "detail": str(e)}, status=500)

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