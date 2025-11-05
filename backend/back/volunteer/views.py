from django.http import JsonResponse
from django.views.decorators.http import require_GET
from django.db.models import F, Value as V, CharField
from .models import VolunteerHours
from django.db.models.functions import Concat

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