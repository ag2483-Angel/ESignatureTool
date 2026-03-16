from flask import Flask, render_template
from database import init_db
from routes.inventory import inventory_bp

app = Flask(__name__)
app.register_blueprint(inventory_bp)


@app.route("/")
def index():
    return render_template("index.html")


if __name__ == "__main__":
    init_db()
    app.run(debug=True)


# Also init DB when imported by flask CLI
init_db()
