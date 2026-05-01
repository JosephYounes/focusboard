from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from app import db
from models import Project

projects_bp = Blueprint("projects", __name__)


def get_current_user_id():
    return int(get_jwt_identity())


@projects_bp.route("/", methods=["GET"])
@jwt_required()
def get_projects():
    uid = get_current_user_id()
    projects = Project.query.filter_by(owner_id=uid).order_by(Project.created_at.desc()).all()
    return jsonify([p.to_dict() for p in projects]), 200


@projects_bp.route("/", methods=["POST"])
@jwt_required()
def create_project():
    uid = get_current_user_id()
    data = request.get_json()
    title = data.get("title", "").strip()
    if not title:
        return jsonify({"error": "Title is required"}), 400
    try:
        project = Project(owner_id=uid, title=title, description=data.get("description", ""))
        db.session.add(project)
        db.session.commit()
        return jsonify(project.to_dict()), 201
    except Exception:
        db.session.rollback()
        return jsonify({"error": "Could not create project"}), 500


@projects_bp.route("/<int:project_id>", methods=["GET"])
@jwt_required()
def get_project(project_id):
    uid = get_current_user_id()
    project = Project.query.filter_by(id=project_id, owner_id=uid).first_or_404()
    return jsonify(project.to_dict()), 200


@projects_bp.route("/<int:project_id>", methods=["PATCH"])
@jwt_required()
def update_project(project_id):
    uid = get_current_user_id()
    project = Project.query.filter_by(id=project_id, owner_id=uid).first_or_404()
    data = request.get_json()
    if "title" in data:
        title = data["title"].strip()
        if not title:
            return jsonify({"error": "Title cannot be empty"}), 400
        project.title = title
    if "description" in data:
        project.description = data["description"]
    try:
        db.session.commit()
        return jsonify(project.to_dict()), 200
    except Exception:
        db.session.rollback()
        return jsonify({"error": "Could not update project"}), 500


@projects_bp.route("/<int:project_id>", methods=["DELETE"])
@jwt_required()
def delete_project(project_id):
    uid = get_current_user_id()
    project = Project.query.filter_by(id=project_id, owner_id=uid).first_or_404()
    try:
        db.session.delete(project)
        db.session.commit()
        return jsonify({"message": "Project deleted"}), 200
    except Exception:
        db.session.rollback()
        return jsonify({"error": "Could not delete project"}), 500
