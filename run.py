from app import create_app
import os
import socket

def find_available_port(start_port, max_attempts=10):
    port = start_port
    for _ in range(max_attempts):
        try:
            with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as s:
                s.bind(('0.0.0.0', port))
                return port
        except OSError:
            port += 1
    raise OSError(f"No available ports in range {start_port}-{start_port + max_attempts - 1}")

app = create_app()

if __name__ == '__main__':
    # Create necessary directories
    os.makedirs('app/static/notes', exist_ok=True)
    
    # Find an available port
    port = find_available_port(5000)
    
    # Run the application
    print(f"Starting server on port {port}...")
    app.run(debug=True, host='0.0.0.0', port=port)
