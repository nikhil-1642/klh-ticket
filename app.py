
from flask import Flask, request, jsonify, session
from flask_cors import CORS
import mysql.connector
from mysql.connector import Error
from werkzeug.security import generate_password_hash, check_password_hash
from datetime import datetime
import json
import os
import google.generativeai as genai
import smtplib
from email.mime.text import MIMEText
app = Flask(__name__)
app.secret_key = "nikhil@16421"
GOOGLE_API_KEY = "AIzaSyCrywr3G470nJtgfiTD0v609sJINccqBJM"
# ===================== GEMINI CONFIG =====================
genai.configure(api_key=GOOGLE_API_KEY)
model = genai.GenerativeModel("gemini-2.5-flash")

CORS(
    app,
    supports_credentials=True,
    origins=["http://localhost:3000"]
)
app.secret_key = "super-secret-key"
app.config["SESSION_COOKIE_SAMESITE"] = "Lax"
app.config["SESSION_COOKIE_SECURE"] = False  # localhost only

# ===================== DATABASE =====================
def get_db_connection():
    try:
        return mysql.connector.connect(
            host="localhost",
            user="root",
            password="root",
            database="nikhil1",
            auth_plugin="mysql_native_password"
        )
    except Error as e:
        print("DB ERROR:", e)
        return None

# ===================== PASSWORD HELPERS =====================
def hash_password(password):
    return generate_password_hash(password)

def verify_password(stored_hash, password):
    return check_password_hash(stored_hash, password)

# ===================== ISSUE MASTER DATA =====================
ISSUES = {
    "Order Issues": [
        "Order not placed after checkout",
        "Order stuck in Processing",
        "Duplicate order created",
        "Wrong item delivered",
        "Unable to cancel order",
        "Order cancelled automatically",
    ],
    "Payment Issues": [
        "Amount deducted but order not confirmed",
        "Payment failed but money debited",
        "Refund delayed beyond promised time",
        "Double payment for one order",
        "Bank shows success but app shows failure",
        "UPI stuck in pending state",
    ],
    "Delivery Issues": [
        "Delivery delayed",
        "Order marked delivered but not received",
        "Delivery agent unreachable",
        "Wrong delivery address",
        "Damaged package",
        "Partial delivery",
    ],
    "Return & Refund Issues": [
        "Return request rejected",
        "Pickup not scheduled",
        "Pickup done but refund not initiated",
        "Partial refund received",
        "Refund credited to wrong account",
        "Refund status unclear",
    ],
    "Account Issues": [
        "OTP not received",
        "Account blocked",
        "Password reset not working",
        "Multiple accounts created",
        "Wallet balance not visible",
    ],
    "Offers / App Issues": [
        "Coupon not applied",
        "Cashback not credited",
        "Wallet balance mismatch",
        "Wallet deducted but order failed",
        "App crashes during checkout",
        "Payment page not loading",
    ],
}

# ===================== GEMINI MAPPING =====================
def map_issue_with_gemini(user_text: str):
    """
    Uses Gemini ONLY to classify intent.
    Output is validated strictly against ISSUES.
    """

    prompt = f"""
You are an expert customer-support issue classifier.

Your task:
- Identify EXACTLY ONE category
- Identify EXACTLY ONE problem
- ONLY choose from the provided list
- NEVER invent new text

Allowed Issues (STRICT ENUM):
{json.dumps(ISSUES, indent=2)}

Examples:

User: "Money deducted but order did not place"
Result:
{{"category":"Payment Issues","problem":"Amount deducted but order not confirmed"}}

User: "Refund not received after pickup"
Result:
{{"category":"Return & Refund Issues","problem":"Pickup done but refund not initiated"}}

User: "Order shows delivered but I didn't get it"
Result:
{{"category":"Delivery Issues","problem":"Order marked delivered but not received"}}

Now classify:

User: "{user_text}"

Respond ONLY in valid JSON:
{{"category":"<category>","problem":"<problem>"}}
"""

    try:
        response = model.generate_content(prompt)
        raw_text = response.text.strip()

        result = json.loads(raw_text)
        category = result.get("category")
        problem = result.get("problem")

        # -------- HARD VALIDATION --------
        if category not in ISSUES:
            raise ValueError("Invalid category from Gemini")

        if problem not in ISSUES[category]:
            raise ValueError("Invalid problem from Gemini")

        return {
            "category": category,
            "problem": problem,
            "confidence": "high"
        }

    except Exception as e:
        print("Gemini mapping failed:", e)
        return {
            "category": "Unknown",
            "problem": "Unable to classify issue",
            "confidence": "low"
        }

# ===================== SEARCH ENDPOINT =====================
@app.route("/search-issues")
def search_issues():
    query = request.args.get("q", "").lower().strip()
    results = []

    if not query:
        return jsonify({"results": []})

    for category, problems in ISSUES.items():
        for problem in problems:
            score = problem.lower().count(query)
            if score > 0:
                results.append({
                    "category": category,
                    "problem": problem,
                    "score": score
                })

    results.sort(key=lambda x: x["score"], reverse=True)
    return jsonify({"results": results})

# ===================== MAP ISSUE ENDPOINT =====================
@app.route("/map-issue", methods=["POST"])
def map_issue():
    data = request.get_json()
    user_text = data.get("prompt", "").strip()

    if not user_text:
        return jsonify({"error": "Prompt is required"}), 400

    mapped = map_issue_with_gemini(user_text)
    return jsonify(mapped)

# ===================== AUTH (OPTIONAL BUT CLEAN) =====================
@app.route("/register", methods=["POST"])
def register():
    data = request.get_json()

    required = ["name", "email", "password", "address", "village", "mobile_number", "district", "state"]
    if not all(data.get(k) for k in required):
        return jsonify({"success": False, "message": "All fields required"}), 400

    conn = get_db_connection()
    cursor = conn.cursor(dictionary=True)

    cursor.execute("SELECT id FROM users WHERE email=%s", (data["email"],))
    if cursor.fetchone():
        return jsonify({"success": False, "message": "Email already exists"}), 409

    cursor.execute(
        """
        INSERT INTO users
        (name,email,password,address,village,mobile_number,district,state,created_at)
        VALUES (%s,%s,%s,%s,%s,%s,%s,%s,%s)
        """,
        (
            data["name"],
            data["email"],
            hash_password(data["password"]),
            data["address"],
            data["village"],
            data["mobile_number"],
            data["district"],
            data["state"],
            datetime.now()
        )
    )

    conn.commit()
    cursor.close()
    conn.close()

    return jsonify({"success": True}), 201
def generate_ticket_response(category, sub_issue, description):
    prompt = f"""
You are a customer support assistant.
A user has reported an issue.

Category: {category}
Sub-Issue: {sub_issue}
Description: {description}

Write a professional, empathetic, and concise email to the responsible team.
Include:
- Apology to the customer
- Suggested next steps for resolving the issue
"""

    response = model.generate_content(prompt)
    return response.text


@app.route("/login", methods=["POST"])
def login():
    data = request.get_json()
    conn = get_db_connection()
    cursor = conn.cursor(dictionary=True)

    cursor.execute("SELECT * FROM users WHERE email=%s", (data.get("email"),))
    user = cursor.fetchone()

    cursor.close()
    conn.close()

    if user and verify_password(user["password"], data.get("password")):
        session["user_id"] = user["id"]
        return jsonify({"success": True, "user_id": user["id"]})

    return jsonify({"success": False, "message": "Invalid credentials"}), 401
# ===================== RAISE TICKET =====================
CATEGORY_MAP = {
    "Payment Issues": "Payment",
    "Return & Refund Issues": "Refund",
    "Delivery Issues": "Damage",
    "Order Issues": "Pickup",
}


def send_ticket_email(to_email, ticket_id, user_email, category, sub_issue, description, ai_response):
    subject = f"New Ticket #{ticket_id}: {sub_issue}"
    body = f"""
Hello Team,

A new ticket has been raised.

Ticket ID: {ticket_id}
Category: {category}
Sub-Issue: {sub_issue}
User Email: {user_email}
Description: {description}

Suggested Response from AI:
{ai_response}

Please contact the user and resolve this issue promptly.

Thanks,
Support System
"""

    msg = MIMEText(body)
    msg['From'] = "paterinikhil0888@gmail.com"
    msg['To'] = to_email
    msg['Subject'] = subject

    try:
        with smtplib.SMTP("smtp.gmail.com", 587) as server:
            server.starttls()
            server.login("paterinikhil0888@gmail.com", "npti titq hnqq crak")  # Use Gmail app password
            server.send_message(msg)
        print("Ticket email sent successfully!")
    except Exception as e:
        print("Failed to send email:", e)
        
TEAM_EMAILS = {
    "Refund": "lingampellydhathrika@gmail.com",
    "Pickup": "lingampellydhathrika@gmail.com",
    "Damage": "lingampellydhathrika@gmail.com",
    "Payment": "mythiliputta@gmail.com"
}
def send_issue_raised_confirmation(ticket_id, sub_issue):
    subject = f"Issue Raised Successfully - Ticket #{ticket_id}"
    body = f"""
Hello,

Your issue has been successfully raised.

Ticket ID: {ticket_id}
Issue: {sub_issue}

For further details, please contact:
📞 Phone: 9390286430
📧 Email: paterinikhil0888@gmail.com

Thank you,
Support System
"""

    msg = MIMEText(body)
    msg['From'] = "paterinikhil0888@gmail.com"
    msg['To'] = "paterinikhil0888@gmail.com"
    msg['Subject'] = subject

    try:
        with smtplib.SMTP("smtp.gmail.com", 587) as server:
            server.starttls()
            server.login("paterinikhil0888@gmail.com", "npti titq hnqq crak")
            server.send_message(msg)
        print("Issue raised confirmation email sent!")
    except Exception as e:
        print("Failed to send confirmation email:", e)

@app.route("/raise-ticket", methods=["POST"])
def raise_ticket():
    if "user_id" not in session:
        return jsonify({"success": False, "message": "Unauthorized"}), 401

    data = request.get_json()

    raw_category = data.get("category")
    category = CATEGORY_MAP.get(raw_category)

    sub_issue = data.get("title")
    description = data.get("description")
    user_raw_text = data.get("user_raw_text", "")
    ai_confidence = data.get("ai_confidence", "high")

    if not all([category, sub_issue, description]):
        return jsonify({"success": False, "message": "Missing required fields"}), 400

    conn = get_db_connection()
    cursor = conn.cursor()

    try:
        cursor.execute(
            "SELECT email FROM users WHERE id=%s",
            (session["user_id"],)
        )
        row = cursor.fetchone()

        if not row:
            return jsonify({"success": False, "message": "User email not found"}), 400

        user_email = row[0]

        cursor.execute("""
            INSERT INTO tickets
            (user_id, category, sub_issue, title, description, user_raw_text, ai_confidence, user_email)
            VALUES (%s, %s, %s, %s, %s, %s, %s, %s)
        """, (
            session["user_id"], category, sub_issue, sub_issue,
            description, user_raw_text, ai_confidence, user_email
        ))

        conn.commit()
        ticket_id = cursor.lastrowid

    except Exception as e:
        conn.rollback()
        return jsonify({"success": False, "message": str(e)}), 500

    finally:
        cursor.close()
        conn.close()

    ai_response = generate_ticket_response(category, sub_issue, description)
    send_ticket_email(TEAM_EMAILS[category], ticket_id, user_email,
                      category, sub_issue, description, ai_response)
    send_issue_raised_confirmation(ticket_id, sub_issue)
    return jsonify({
        "success": True,
        "ticket_id": ticket_id,
        "message": "Ticket raised successfully"
    }), 201

# ===================== MY TICKETS =====================
@app.route("/my-tickets", methods=["GET"])
def my_tickets():
    if "user_id" not in session:
        return jsonify({"message": "Unauthorized"}), 401

    conn = get_db_connection()
    cursor = conn.cursor(dictionary=True)

    cursor.execute(
        """
        SELECT
            id,
            category,
            sub_issue,
            status,
            priority,
            created_at
        FROM tickets
        WHERE user_id = %s
        ORDER BY created_at DESC
        """,
        (session["user_id"],)
    )

    tickets = cursor.fetchall()
    cursor.close()
    conn.close()

    return jsonify({"tickets": tickets}), 200
# ===================== TICKET DETAILS =====================
@app.route("/ticket/<int:ticket_id>", methods=["GET"])
def ticket_details(ticket_id):
    if "user_id" not in session:
        return jsonify({"message": "Unauthorized"}), 401

    conn = get_db_connection()
    cursor = conn.cursor(dictionary=True)

    cursor.execute(
        """
        SELECT
            id,
            category,
            sub_issue,
            title,
            description,
            user_raw_text,
            status,
            priority,
            ai_confidence,
            created_at,
            updated_at
        FROM tickets
        WHERE id = %s AND user_id = %s
        """,
        (ticket_id, session["user_id"])
    )

    ticket = cursor.fetchone()
    cursor.close()
    conn.close()

    if not ticket:
        return jsonify({"message": "Ticket not found"}), 404

    return jsonify({"ticket": ticket}), 200
@app.route("/shop-items", methods=["GET"])
def shop_items():
    conn = get_db_connection()
    cursor = conn.cursor(dictionary=True)

    cursor.execute("""
        SELECT id, name, category, image_url, price, quantity_in_stock, date_added
        FROM products
        ORDER BY date_added DESC
    """)

    items = cursor.fetchall()
    cursor.close()
    conn.close()

    return jsonify({"items": items})
def send_order_confirmation_email(order_id, user_email, order_data):
    subject = f"Order Confirmation - Order #{order_id}"

    body = f"""
Hello,

Thank you for ordering from our e-commerce platform! 🎉

Here are your order details:

Order ID: {order_id}
Product: {order_data['pickles']}
Quantity: {order_data['quantity']}
Item Cost: ₹{order_data['cost']}
Delivery Charge: ₹{order_data['delivery_charge']}
Total Amount: ₹{order_data['final_cost']}
Payment Method: {order_data['payment_type']}

We are processing your order and will notify you once it is shipped.

If you have any questions, feel free to raise a support ticket from the app.

Thanks again for shopping with us!
E-Commerce Support Team
"""

    msg = MIMEText(body)
    msg["From"] = "paterinikhil0888@gmail.com"
    msg["To"] = user_email
    msg["Subject"] = subject

    try:
        with smtplib.SMTP("smtp.gmail.com", 587) as server:
            server.starttls()
            server.login("paterinikhil0888@gmail.com", "npti titq hnqq crak")
            server.send_message(msg)
        print("Order confirmation email sent")
    except Exception as e:
        print("Failed to send order email:", e)

@app.route("/create-order", methods=["POST"])
def create_order():
    data = request.get_json()

    # ------------------ Extract fields ------------------
    user_id = data.get("user_id")
    shop_id = data.get("shop_id")
    pickles = data.get("pickles")
    quantity = data.get("quantity")
    cost = data.get("cost")

    delivery_charge = data.get("delivery_charge", 0.0)
    final_cost = data.get("final_cost", 0.0)
    latitude = data.get("latitude", 0.0)
    longitude = data.get("longitude", 0.0)
    distance = data.get("distance", 0.0)

    payment_type = data.get("payment_type", "COD")
    status = data.get("status", "pending")

    # ------------------ Validation ------------------
    if not all([user_id, shop_id, pickles, quantity, cost, final_cost]):
        return jsonify({
            "success": False,
            "message": "Missing required fields"
        }), 400

    conn = get_db_connection()
    if not conn:
        return jsonify({
            "success": False,
            "message": "Database connection error"
        }), 500

    try:
        cursor = conn.cursor()

        # ------------------ Insert Order ------------------
        cursor.execute(
            """
            INSERT INTO orders
            (user_id, shop_id, pickles, quantity, cost, status, created_at,
             latitude, longitude, distance, delivery_charge, final_cost, payment_type)
            VALUES (%s, %s, %s, %s, %s, %s, NOW(),
                    %s, %s, %s, %s, %s, %s)
            """,
            (
                user_id, shop_id, pickles, quantity, cost, status,
                latitude, longitude, distance, delivery_charge,
                final_cost, payment_type
            )
        )

        conn.commit()
        order_id = cursor.lastrowid

        # ------------------ Send Email ------------------
        send_order_confirmation_email(
            order_id=order_id,
            user_email="paterinikhil0888@gmail.com",
            order_data={
                "pickles": pickles,
                "quantity": quantity,
                "cost": cost,
                "delivery_charge": delivery_charge,
                "final_cost": final_cost,
                "payment_type": payment_type
            }
        )

        return jsonify({
            "success": True,
            "message": "Order created successfully",
            "order_id": order_id
        }), 201

    except Exception as e:
        conn.rollback()
        return jsonify({
            "success": False,
            "message": str(e)
        }), 500

    finally:
        cursor.close()
        conn.close()
def send_ticket_email_ai(ticket_id, user_email, reason, description):
    ai_result = analyze_issue_with_gemini(reason, description)

    category = ai_result["category"]
    action = ai_result["action"]

    team_name, team_email = resolve_team_by_category(category)

    body = generate_ai_email(
        ticket_id,
        user_email,
        category,
        description,
        action
    )

    msg = MIMEText(body)
    msg["From"] = "paterinikhil0888@gmail.com"
    msg["To"] = team_email
    msg["Subject"] = f"[{team_name}] Ticket #{ticket_id}"

    try:
        with smtplib.SMTP("smtp.gmail.com", 587) as server:
            server.starttls()
            server.login(
                "paterinikhil0888@gmail.com",
                "npti titq hnqq crak"
            )
            server.send_message(msg)

        print(f"✅ Ticket routed to {team_name}")

    except Exception as e:
        print("❌ Email sending failed:", e)
def generate_ai_email(ticket_id, user_email, category, description, action):
    return f"""
🚨 New Support Ticket (AI Classified)

Ticket ID: {ticket_id}
User Email: {user_email}
Category: {category.upper()}

Customer Issue:
{description}

AI Suggested Action:
{action}

Please take ownership and resolve this issue.

— Automated Support System (Gemini AI)
"""
def resolve_team_by_category(category):
    if category == "refund":
        return ("Refund Team", "lingampellydhathrika@gmail.com")
    if category == "damage":
        return ("Damage Team", "lingampellydhathrika@gmail.com")
    if category == "payment":
        return ("Payment Team", "mythiliputta@gmail.com")
    if category == "pickup":
        return ("Pickup Team", "lingampellydhathrika@gmail.com")

    return ("Support Team", "support@gmail.com")
def analyze_issue_with_gemini(reason, description):
    prompt = f"""
You are a customer support AI.

Based on the issue below, classify it into ONE of these categories:
- refund
- damage
- payment
- pickup
- general

Also give a 1-line action suggestion for the support team.

Issue Reason: {reason}
Issue Description: {description}

Respond ONLY in JSON like this:
{{
  "category": "",
  "action": ""
}}
"""

    response = model.generate_content(prompt)
    text = response.text.strip()

    try:
        return json.loads(text)
    except:
        return {
            "category": "general",
            "action": "Manually review the issue"
        }

@app.route("/return-order/<int:order_id>", methods=["POST"])
def return_order(order_id):
    data = request.get_json()
    reason = data.get("reason")
    description = data.get("description", "")

    if not reason:
        return jsonify({
            "success": False,
            "message": "Return reason is required"
        }), 400

    conn = get_db_connection()
    if not conn:
        return jsonify({
            "success": False,
            "message": "Database connection error"
        }), 500

    try:
        cursor = conn.cursor(dictionary=True)

        # 1️⃣ Check order
        cursor.execute("""
    SELECT o.status, u.email AS user_email
    FROM orders o
    JOIN users u ON o.user_id = u.id
    WHERE o.id = %s
""", (order_id,))

        order = cursor.fetchone()

        if not order:
            return jsonify({"success": False, "message": "Order not found"}), 404

        if order["status"].lower() != "delivered":
            return jsonify({
                "success": False,
                "message": "Return allowed only after delivery"
            }), 400

        # 2️⃣ Update return info
        cursor.execute("""
            UPDATE orders
            SET
                status = 'return_requested',
                return_reason = %s,
                return_status = 'requested'
            WHERE id = %s
        """, (reason, order_id))

        conn.commit()

        # 🔥 3️⃣ CALL GEMINI + SEND MAIL (HERE!)
        send_ticket_email_ai(
            ticket_id=order_id,
            user_email=order["user_email"],
            reason=reason,
            description=description
        )

        return jsonify({
            "success": True,
            "message": "Return request submitted and support team notified"
        })

    except Exception as e:
        conn.rollback()
        return jsonify({
            "success": False,
            "message": str(e)
        }), 500

    finally:
        cursor.close()
        conn.close()


@app.route("/shop-item/<int:item_id>", methods=["GET"])
def get_shop_item(item_id):
    conn = get_db_connection()
    cursor = conn.cursor(dictionary=True)
    cursor.execute("SELECT * FROM products WHERE id=%s", (item_id,))
    item = cursor.fetchone()
    if item:
        return jsonify({"success": True, "item": item})
    return jsonify({"success": False, "message": "Item not found"}), 404
@app.route("/my-orders")
def my_orders():
    user_id = request.args.get("user_id")
    if not user_id:
        return jsonify({"success": False, "message": "user_id is required"}), 400

    conn = get_db_connection()
    cursor = conn.cursor(dictionary=True)
    cursor.execute("""SELECT  o.*,p.image_url,p.category, p.price AS product_price FROM orders o LEFT JOIN products p ON o.pickles = p.name WHERE o.user_id = %s ORDER BY o.created_at DESC """, (user_id,))
    orders = cursor.fetchall()
    cursor.close()
    conn.close()

    return jsonify({"success": True, "orders": orders})
@app.route("/order/<int:order_id>")
def order_detail(order_id):
    conn = get_db_connection()
    cursor = conn.cursor(dictionary=True)
    cursor.execute("SELECT * FROM orders WHERE id=%s", (order_id,))
    order = cursor.fetchone()
    cursor.close()
    conn.close()
    if order:
        return jsonify({"success": True, "order": order})
    else:
        return jsonify({"success": False, "message": "Order not found"}), 404
@app.route("/cancel-order/<int:order_id>", methods=["PATCH"])
def cancel_order(order_id):
    conn = get_db_connection()
    cursor = conn.cursor(dictionary=True)

    try:
        # Fetch the current order
        cursor.execute("SELECT status FROM orders WHERE id = %s", (order_id,))
        order = cursor.fetchone()
        if not order:
            return jsonify({"success": False, "message": "Order not found"}), 404

        if order["status"].lower() == "delivered":
            return jsonify({"success": False, "message": "Delivered orders cannot be cancelled"}), 400

        # Update the status to 'cancelled'
        cursor.execute(
            "UPDATE orders SET status = %s WHERE id = %s",
            ("cancelled", order_id)
        )
        conn.commit()

        return jsonify({"success": True, "message": "Order cancelled successfully"}), 200

    except Exception as e:
        print("Error cancelling order:", e)
        return jsonify({"success": False, "message": "Server error"}), 500
    finally:
        cursor.close()
        conn.close()
# ===================== RUN =====================
if __name__ == "__main__":
    app.run(port=5050, debug=True)
