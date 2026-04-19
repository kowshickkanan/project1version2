import io
import os
from flask import Flask, render_template, request, jsonify, send_file
from serpapi import GoogleSearch
import openpyxl
from dotenv import load_dotenv

load_dotenv()

app = Flask(__name__)

# SerpApi Key from original code
SERPAPI_KEY = os.getenv("SERPAPI_KEY", "09b7477a8f0e2d1b252681540b16d8d118a199d49b965d63acadb4574065a48f")

@app.route("/")
def index():
    return render_template("index.html")

@app.route("/search", methods=["POST"])
def search():
    try:
        data = request.json
        product_name = data.get("pname")
        country = data.get("country")
        state = data.get("sname")
        district = data.get("dname")

        if not all([product_name, country, state, district]):
            return jsonify({"error": "All fields are required"}), 400

        location_str = f"{district}, {state}, {country}"
        full_query = f"{product_name} in {location_str}"
        
        params = {
            "engine": "google_maps",
            "q": full_query,
            "type": "search",
            "api_key": SERPAPI_KEY
        }

        search_client = GoogleSearch(params)
        results = search_client.get_dict()
        
        if "error" in results:
            return jsonify({"error": results['error']}), 500
            
        local_results = results.get("local_results", [])
        
        # Format results for frontend
        formatted_results = []
        for place in local_results:
            formatted_results.append({
                "name": place.get("title"),
                "phone": place.get("phone", "No phone available"),
                "address": place.get("address", "No address available"),
                "rating": place.get("rating", "N/A"),
                "reviews": place.get("reviews", 0)
            })

        return jsonify({
            "success": True,
            "results": formatted_results,
            "count": len(formatted_results)
        })

    except Exception as e:
        print(f"Error: {str(e)}")
        return jsonify({"error": str(e)}), 500

@app.route("/download", methods=["POST"])
def download():
    try:
        data = request.json
        results = data.get("results", [])

        if not results:
            return jsonify({"error": "No results to download"}), 400

        # Create Excel in memory
        wb = openpyxl.Workbook()
        ws = wb.active
        ws.title = "Leads"
        
        # Header row
        ws.append(["Product Name", "Phone", "Address", "Rating", "Reviews"])
        
        # Data rows
        for item in results:
            ws.append([
                item.get("name"),
                item.get("phone"),
                item.get("address"),
                item.get("rating"),
                item.get("reviews")
            ])

        # Style header
        for cell in ws[1]:
            cell.font = openpyxl.styles.Font(bold=True)
            cell.fill = openpyxl.styles.PatternFill(start_color="FFEE00", end_color="FFEE00", fill_type="solid")

        excel_file = io.BytesIO()
        wb.save(excel_file)
        excel_file.seek(0)

        return send_file(
            excel_file,
            mimetype="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
            download_name="leads.xlsx",
            as_attachment=True
        )

    except Exception as e:
        return jsonify({"error": str(e)}), 500

if __name__ == "__main__":
    app.run(debug=True)
