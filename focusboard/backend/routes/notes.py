from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from app import db
from models import Note, Project

notes_bp = Blueprint("notes", __name__)


def get_current_user_id():
    return int(get_jwt_identity())


@notes_bp.route("/project/<int:project_id>", methods=["GET"])
@jwt_required()
def get_notes(project_id):
    uid = get_current_user_id()
    if not Project.query.filter_by(id=project_id, owner_id=uid).first():
        return jsonify({"error": "Project not found"}), 404
    task_id = request.args.get("task_id")
    query = Note.query.filter_by(project_id=project_id)
    if task_id:
        query = query.filter_by(task_id=int(task_id))
    notes = query.order_by(Note.created_at.desc()).all()
    return jsonify([n.to_dict() for n in notes]), 200


@notes_bp.route("/project/<int:project_id>", methods=["POST"])
@jwt_required()
def create_note(project_id):
    uid = get_current_user_id()
    if not Project.query.filter_by(id=project_id, owner_id=uid).first():
        return jsonify({"error": "Project not found"}), 404
    data = request.get_json()
    content = data.get("content", "").strip()
    if not content:
        return jsonify({"error": "Content is required"}), 400
    try:
        note = Note(
            project_id=project_id,
            task_id=data.get("task_id"),
            author_id=uid,
            content=content,
        )
        db.session.add(note)
        db.session.commit()
        return jsonify(note.to_dict()), 201
    except Exception:
        db.session.rollback()
        return jsonify({"error": "Could not create note"}), 500


@notes_bp.route("/<int:note_id>", methods=["PATCH"])
@jwt_required()
def update_note(note_id):
    uid = get_current_user_id()
    note = Note.query.get_or_404(note_id)
    if note.author_id != uid:
        return jsonify({"error": "Unauthorized"}), 403
    data = request.get_json()
    content = data.get("content", "").strip()
    if not content:
        return jsonify({"error": "Content is required"}), 400
    note.content = content
    try:
        db.session.commit()
        return jsonify(note.to_dict()), 200
    except Exception:
        db.session.rollback()
        return jsonify({"error": "Could not update note"}), 500


@notes_bp.route("/<int:note_id>", methods=["DELETE"])
@jwt_required()
def delete_note(note_id):
    uid = get_current_user_id()
    note = Note.query.get_or_404(note_id)
    if note.author_id != uid:
        return jsonify({"error": "Unauthorized"}), 403
    try:
        db.session.delete(note)
        db.session.commit()
        return jsonify({"message": "Note deleted"}), 200
    except Exception:
        db.session.rollback()
        return jsonify({"error": "Could not delete note"}), 500
