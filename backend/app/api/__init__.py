from app.api.health import health_bp
from app.api.learning import learning_bp


def register_blueprints(app):
    """Register API blueprints with the Flask app."""
    app.register_blueprint(health_bp, url_prefix="/api")
    app.register_blueprint(learning_bp, url_prefix="/api")
