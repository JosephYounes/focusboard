from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from app import db
from models import Report, Project, Task, Note
from datetime import datetime, timedelta

reports_bp = Blueprint("reports", __name__)


def get_current_user_id():
    return int(get_jwt_identity())


def generate_summary(project, tasks, notes, since):
    """Server-side heuristic summarization — no external API needed."""
    total = len(tasks)
    done = [t for t in tasks if t.status == "done"]
    in_progress = [t for t in tasks if t.status == "in_progress"]
    todo = [t for t in tasks if t.status == "todo"]
    high_priority = [t for t in tasks if t.priority == "high" and t.status != "done"]

    lines = [
        f"📋 Snapshot for '{project.title}' — {datetime.utcnow().strftime('%B %d, %Y')}",
        "",
        f"Tasks: {len(done)}/{total} done · {len(in_progress)} in progress · {len(todo)} to do",
    ]

    if high_priority:
        lines.append(f"⚠️  {len(high_priority)} high-priority task(s) still open: " +
                     ", ".join(t.title for t in high_priority[:3]))

    if done:
        lines.append("\n✅ Recently completed:")
        for t in done[:5]:
            lines.append(f"   • {t.title}")

    if notes:
        lines.append(f"\n📝 {len(notes)} note(s) added since last snapshot:")
        for n in notes[:3]:
            preview = n.content[:100] + ("…" if len(n.content) > 100 else "")
            lines.append(f"   • {preview}")

    if total > 0:
        pct = int(len(done) / total * 100)
        lines.append(f"\n📊 Overall completion: {pct}%")

    return "\n".join(lines)


@reports_bp.route("/project/<int:project_id>/generate", methods=["POST"])
@jwt_required()
def generate_report(project_id):
    uid = get_current_user_id()
    project = Project.query.filter_by(id=project_id, owner_id=uid).first_or_404()

    # Default: look back 7 days
    data = request.get_json() or {}
    days_back = data.get("days_back", 7)
    since = datetime.utcnow() - timedelta(days=days_back)

    tasks = Task.query.filter_by(project_id=project_id).all()
    recent_notes = Note.query.filter(
        Note.project_id == project_id,
        Note.created_at >= since
    ).order_by(Note.created_at.desc()).all()

    content = {
        "period_days": days_back,
        "generated_at": datetime.utcnow().isoformat(),
        "tasks": {
            "total": len(tasks),
            "done": len([t for t in tasks if t.status == "done"]),
            "in_progress": len([t for t in tasks if t.status == "in_progress"]),
            "todo": len([t for t in tasks if t.status == "todo"]),
        },
        "recent_notes_count": len(recent_notes),
    }

    summary_text = generate_summary(project, tasks, recent_notes, since)

    try:
        report = Report(
            project_id=project_id,
            generated_by=uid,
            content=content,
            summary_text=summary_text,
        )
        db.session.add(report)
        db.session.commit()
        return jsonify(report.to_dict()), 201
    except Exception:
        db.session.rollback()
        return jsonify({"error": "Could not save report"}), 500


@reports_bp.route("/project/<int:project_id>", methods=["GET"])
@jwt_required()
def get_reports(project_id):
    uid = get_current_user_id()
    if not Project.query.filter_by(id=project_id, owner_id=uid).first():
        return jsonify({"error": "Project not found"}), 404
    reports = Report.query.filter_by(project_id=project_id).order_by(Report.created_at.desc()).all()
    return jsonify([r.to_dict() for r in reports]), 200


@reports_bp.route("/<int:report_id>", methods=["DELETE"])
@jwt_required()
def delete_report(report_id):
    uid = get_current_user_id()
    report = Report.query.get_or_404(report_id)
    project = Project.query.filter_by(id=report.project_id, owner_id=uid).first()
    if not project:
        return jsonify({"error": "Unauthorized"}), 403
    try:
        db.session.delete(report)
        db.session.commit()
        return jsonify({"message": "Report deleted"}), 200
    except Exception:
        db.session.rollback()
        return jsonify({"error": "Could not delete report"}), 500
