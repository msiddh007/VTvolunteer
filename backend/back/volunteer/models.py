from django.db import models

class Student(models.Model):
    student_id = models.AutoField(primary_key=True)
    first_name = models.CharField(max_length=50)
    last_name  = models.CharField(max_length=50)
    email      = models.CharField(max_length=100, unique=True, null=True, blank=True)
    phone      = models.CharField(max_length=15, null=True, blank=True)
    grade_level = models.IntegerField(null=True, blank=True)
    created_at  = models.DateTimeField()

    class Meta:
        db_table = "students"
        managed = False

class VolunteerHours(models.Model):
    log_id = models.AutoField(primary_key=True)
    student = models.ForeignKey(Student, on_delete=models.CASCADE, db_column="student_id")
    supervisor_id = models.IntegerField(null=True, blank=True)
    activity = models.CharField(max_length=100)
    organization = models.CharField(max_length=100, null=True, blank=True)
    hours = models.DecimalField(max_digits=5, decimal_places=2)
    date = models.DateField()
    notes = models.TextField(null=True, blank=True)
    verified = models.BooleanField(default=False)
    created_at = models.DateTimeField()

    class Meta:
        db_table = "volunteer_hours"
        managed = False