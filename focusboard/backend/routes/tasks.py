from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from app import db
from models import Task, Project
from datetime import datetime

tasks_bp = Blueprint("tasks", __name__)


def get_current_user_id():
    return int(get_jwt_identity())


def verify_project_ownership(project_id, user_id):
    return Project.query.filter_by(id=project_id, owner_id=user_id).first()


@tasks_bp.route("/project/<int:project_id>", methods=["GET"])
@jwt_required()
def get_tasks(project_id):
    uid = get_current_user_id()
    if not verify_project_ownership(project_id, uid):
        return jsonify({"error": "Project not found"}), 404
    tasks = Task.query.filter_by(project_id=project_id).order_by(Task.created_at.desc()).all()
    return jsonify([t.to_dict() for t in tasks]), 200


@tasks_bp.route("/project/<int:project_id>", methods=["POST"])
@jwt_required()
def create_task(project_id):
    uid = get_current_user_id()
    if not verify_project_ownership(project_id, uid):
        return jsonify({"error": "Project not found"}), 404
    data = request.get_json()
    title = data.get("title", "").strip()
    if not title:
        return jsonify({"error": "Title is required"}), 400
    status = data.get("status", "todo")
    priority = data.get("priority", "medium")
    if status not in Task.STATUS_OPTIONS:
        return jsonify({"error": f"Status must be one of {Task.STATUS_OPTIONS}"}), 400
    if priority not in Task.PRIORITY_OPTIONS:
        return jsonify({"error": f"Priority must be one of {Task.PRIORITY_OPTIONS}"}), 400
    due_date = None
    if data.get("due_date"):
        try:
            due_date = datetime.fromisoformat(data["due_date"])
        except ValueError:
            return jsonify({"error": "Invalid due_date format"}), 400
    try:
        task = Task(
            project_id=project_id,
            title=title,
            description=data.get("description", ""),
            status=status,
            priority=priority,
            due_date=due_date,
        )
        db.session.add(task)
        db.session.commit()
        return jsonify(task.to_dict()), 201
    except Exception:
        db.session.rollback()
        return jsonify({"error": "Could not create task"}), 500


@tasks_bp.route("/<int:task_id>", methods=["PATCH"])
@jwt_required()
def update_task(task_id):
    uid = get_current_user_id()
    task = Task.query.get_or_404(task_id)
    if not verify_project_ownership(task.project_id, uid):
        return jsonify({"error": "Unauthorized"}), 403
    data = request.get_json()
    if "title" in data:
        title = data["title"].strip()
        if not title:
            return jsonify({"error": "Title cannot be empty"}), 400
        task.title = title
    if "description" in data:
        task.description = data["description"]
    if "status" in data:
        if data["status"] not in Task.STATUS_OPTIONS:
            return jsonify({"error": f"Status must be one of {Task.STATUS_OPTIONS}"}), 400
        task.status = data["status"]
    if "priority" in data:
        if data["priority"] not in Task.PRIORITY_OPTIONS:
            return jsonify({"error": f"Priority must be one of {Task.PRIORITY_OPTIONS}"}), 400
        task.priority = data["priority"]
    if "due_date" in data:
        try:
            task.due_date = datetime.fromisoformat(data["due_date"]) if data["due_date"] else None
        except ValueError:
            return jsonify({"error": "Invalid due_date format"}), 400
    try:
        db.session.commit()
        return jsonify(task.to_dict()), 200
    except Exception:
        db.session.rollback()
        return jsonify({"error": "Could not update task"}), 500


@tasks_bp.route("/<int:task_id>", methods=["DELETE"])
@jwt_required()
def delete_task(task_id):
    uid = get_current_user_id()
    task = Task.query.get_or_404(task_id)
    if not verify_project_ownership(task.project_id, uid):
        return jsonify({"error": "Unauthorized"}), 403
    try:
        db.session.delete(task)
        db.session.commit()
        return jsonify({"message": "Task deleted"}), 200
    except Exception:
        db.session.rollback()
        return jsonify({"error": "Could not delete task"}), 500
