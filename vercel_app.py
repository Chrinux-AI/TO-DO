from app import create_app
import os

# Create the Flask app
app = create_app()

# This is the entry point for Vercel
api = app

# For local development
if __name__ == "__main__":
    # Create necessary directories
    os.makedirs('app/static/notes', exist_ok=True)
    
    # Run the application
    app.run(debug=True, port=5000)
