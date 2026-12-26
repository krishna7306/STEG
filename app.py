"""Web server for the steganography app.  Run:  python app.py"""

import io
import json
import os

from flask import Flask, jsonify, request, send_file, send_from_directory
from werkzeug.exceptions import HTTPException

from stego.codec import NoMessage, PasswordNeeded
from stego.pipeline import WEIGHTS, ImageProblem, Steganographer, open_image

app = Flask(__name__, static_folder=None)
app.config["MAX_CONTENT_LENGTH"] = 250 * 1024 * 1024
DIST = "frontend/dist"
engine = Steganographer()


def uploaded_image():
    file = request.files.get("image")
    if not file or not file.filename:
        raise ImageProblem("Please choose an image.")
    return open_image(file.stream)


def failure(message, status=400, **extra):
    return jsonify(error=message, **extra), status


@app.errorhandler(ValueError)
def bad_input(exc):
    return failure(str(exc))


@app.errorhandler(HTTPException)
def http_error(exc):
    if exc.code == 413:
        return failure("Image file is too large. The limit is 250 MB.", 413)
    return failure(exc.description, exc.code)


@app.errorhandler(Exception)
def unexpected(exc):
    app.logger.exception("Request failed")
    return failure("Something went wrong. Please try again.", 500)


@app.post("/api/encode")
def encode():
    img = uploaded_image()
    result = engine.hide(img, request.form.get("message", ""), request.form.get("password", ""))
    buf = io.BytesIO()
    # Light compression: big phone photos would otherwise take many seconds
    result.save(buf, format="PNG", compress_level=1 if result.width * result.height > 4_000_000 else 6)
    buf.seek(0)
    return send_file(buf, mimetype="image/png")


@app.post("/api/decode")
def decode():
    img = uploaded_image()
    try:
        return jsonify(found=True, message=engine.reveal(img, request.form.get("password", "")))
    except NoMessage:
        return jsonify(found=False)
    except PasswordNeeded as exc:
        return failure(str(exc), 403, password_needed=True)


@app.post("/api/analyze")
def analyze():
    p = engine.hidden_probability(uploaded_image())
    return jsonify(hidden=p > 0.5, probability=p)


@app.get("/api/status")
def status():
    return jsonify(device=engine.device.type)


@app.get("/api/metrics")
def metrics():
    path = WEIGHTS / "metrics.json"
    if not path.exists():
        return failure("No results yet. Run: python evaluate.py", 404)
    return jsonify(json.loads(path.read_text()))


@app.get("/")
@app.get("/<path:name>")
def frontend(name="index.html"):
    if "." not in name and not name.startswith("api/"):
        name = "index.html"              # app pages such as /decode
    return send_from_directory(DIST, name)


if __name__ == "__main__":
    port = int(os.environ.get("PORT", 5000))
    print(f"\n  Open http://127.0.0.1:{port}\n")
    app.run(port=port)
