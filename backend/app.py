
from flask import Flask, jsonify, request
from flask_cors import CORS
from database import execute_query
from datetime import datetime

app = Flask(__name__)
CORS(app)

DEFAULT_USER_ID = 1

# Get all categories
@app.route('/api/categories', methods=['GET'])
def get_categories():
    query = "SELECT * FROM categories WHERE user_id = %s ORDER BY created_at DESC"
    categories = execute_query(query, (DEFAULT_USER_ID,), fetch=True)
    return jsonify(categories or [])

# Add new category
@app.route('/api/categories', methods=['POST'])
def add_category():
    data = request.json
    name = data.get('name')
    color = data.get('color', '#FF6B6B')
    budget = data.get('budget', 0)
    
    if not name:
        return jsonify({'error': 'Category name is required'}), 400
    
    query = """
        INSERT INTO categories (user_id, name, color, budget) 
        VALUES (%s, %s, %s, %s)
    """
    category_id = execute_query(query, (DEFAULT_USER_ID, name, color, budget))
    
    if category_id:
        return jsonify({
            'id': category_id,
            'name': name,
            'color': color,
            'budget': budget,
            'message': 'Category created successfully'
        }), 201
    else:
        return jsonify({'error': 'Failed to create category'}), 500

# Get all salaries
@app.route('/api/salaries', methods=['GET'])
def get_salaries():
    query = "SELECT * FROM salaries WHERE user_id = %s ORDER BY created_at DESC"
    salaries = execute_query(query, (DEFAULT_USER_ID,), fetch=True)
    return jsonify(salaries or [])

# Add new salary
@app.route('/api/salaries', methods=['POST'])
def add_salary():
    data = request.json
    amount = data.get('amount')
    
    if not amount or float(amount) <= 0:
        return jsonify({'error': 'Valid amount is required'}), 400
    
    query = "INSERT INTO salaries (user_id, amount) VALUES (%s, %s)"
    salary_id = execute_query(query, (DEFAULT_USER_ID, amount))
    
    if salary_id:
        return jsonify({
            'id': salary_id,
            'amount': float(amount),
            'message': 'Salary added successfully'
        }), 201
    else:
        return jsonify({'error': 'Failed to add salary'}), 500

# Get all expenses
@app.route('/api/expenses', methods=['GET'])
def get_expenses():
    query = """
        SELECT e.*, c.name as category_name, c.color as category_color
        FROM expenses e
        JOIN categories c ON e.category_id = c.id
        WHERE e.user_id = %s
        ORDER BY e.created_at DESC
    """
    expenses = execute_query(query, (DEFAULT_USER_ID,), fetch=True)
    return jsonify(expenses or [])

# Add new expense
@app.route('/api/expenses', methods=['POST'])
def add_expense():
    data = request.json
    category_id = data.get('category_id')
    name = data.get('name')
    amount = data.get('amount')
    
    if not all([category_id, name, amount]):
        return jsonify({'error': 'All fields are required'}), 400
    
    if float(amount) <= 0:
        return jsonify({'error': 'Amount must be positive'}), 400
    
    query = """
        INSERT INTO expenses (user_id, category_id, name, amount) 
        VALUES (%s, %s, %s, %s)
    """
    expense_id = execute_query(query, (DEFAULT_USER_ID, category_id, name, amount))
    
    if expense_id:
        return jsonify({
            'id': expense_id,
            'name': name,
            'amount': float(amount),
            'message': 'Expense added successfully'
        }), 201
    else:
        return jsonify({'error': 'Failed to add expense'}), 500

# Get summary
@app.route('/api/summary', methods=['GET'])
def get_summary():
    # Total salaries
    salary_query = "SELECT COALESCE(SUM(amount), 0) as total FROM salaries WHERE user_id = %s"
    salary_result = execute_query(salary_query, (DEFAULT_USER_ID,), fetch=True)
    total_salary = float(salary_result[0]['total']) if salary_result else 0
    
    # Total expenses
    expense_query = "SELECT COALESCE(SUM(amount), 0) as total FROM expenses WHERE user_id = %s"
    expense_result = execute_query(expense_query, (DEFAULT_USER_ID,), fetch=True)
    total_expenses = float(expense_result[0]['total']) if expense_result else 0
    
    # Category-wise spending
    category_query = """
        SELECT c.id, c.name, c.color, c.budget, COALESCE(SUM(e.amount), 0) as spent
        FROM categories c
        LEFT JOIN expenses e ON c.id = e.category_id
        WHERE c.user_id = %s
        GROUP BY c.id, c.name, c.color, c.budget
    """
    category_spending = execute_query(category_query, (DEFAULT_USER_ID,), fetch=True)
    
    return jsonify({
        'total_salary': total_salary,
        'total_expenses': total_expenses,
        'balance': total_salary - total_expenses,
        'category_spending': category_spending or []
    })

if __name__ == '__main__':
    app.run(debug=True, port=5000)

