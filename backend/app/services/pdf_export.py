from io import BytesIO

from reportlab.lib import colors
from reportlab.lib.pagesizes import A4, landscape
from reportlab.pdfgen import canvas


def create_blueprint_pdf(project: dict) -> bytes:
    stream = BytesIO()
    page_width, page_height = landscape(A4)
    pdf = canvas.Canvas(stream, pagesize=(page_width, page_height))
    pdf.setTitle(f"Plot2Home - {project['title']}")
    plot = project["plot"]
    buildable = project["buildable"]
    scale = min(390 / buildable["width_m"], 250 / buildable["length_m"])
    origin_x, origin_y = 55, 75
    for floor in project["floors"]:
        pdf.setFillColor(colors.HexColor("#172638"))
        pdf.setFont("Helvetica-Bold", 20)
        pdf.drawString(40, page_height - 45, f"Plot2Home | Floor {floor['index'] + 1} Plan")
        pdf.setFont("Helvetica", 10)
        pdf.drawString(40, page_height - 65, f"{project['title']}  |  Plot {plot['width']} x {plot['length']} {plot['unit']}")
        pdf.drawString(40, page_height - 80, f"Buildable area: {buildable['area']:.1f} {buildable['area_unit']}  |  Style: {project['house']['style']}")
        pdf.setStrokeColor(colors.HexColor("#1F6FEB"))
        pdf.setLineWidth(2)
        pdf.rect(origin_x, origin_y, buildable["width_m"] * scale, buildable["length_m"] * scale)
        for room in floor["rooms"]:
            x = (room["x"] - buildable["origin_m"][0]) * scale + origin_x
            y = (room["y"] - buildable["origin_m"][1]) * scale + origin_y
            pdf.setStrokeColor(colors.HexColor("#62758A"))
            pdf.setLineWidth(0.8)
            pdf.rect(x, y, room["width"] * scale, room["length"] * scale)
            pdf.setFillColor(colors.HexColor("#26384B"))
            pdf.setFont("Helvetica", 7)
            pdf.drawCentredString(x + room["width"] * scale / 2, y + room["length"] * scale / 2 + 3, room["name"])
            pdf.drawCentredString(x + room["width"] * scale / 2, y + room["length"] * scale / 2 - 7, f"{room['width']:.1f} x {room['length']:.1f} m")
        x_text = 500
        pdf.setFont("Helvetica-Bold", 12)
        pdf.drawString(x_text, page_height - 120, "Configuration")
        pdf.setFont("Helvetica", 10)
        house = project["house"]
        pdf.drawString(x_text, page_height - 140, f"{house['floors']} floor(s) | {house['bedrooms']} bedroom(s)")
        pdf.drawString(x_text, page_height - 155, f"{house['bathrooms']} bathroom(s) | {house['style']} style")
        pdf.setFont("Helvetica-Bold", 12)
        pdf.drawString(x_text, page_height - 195, f"Estimated total: {project['estimate']['currency']} {project['estimate']['total']:,.0f}")
        pdf.setFont("Helvetica", 8)
        disclaimer = project["estimate"]["disclaimer"]
        pdf.drawString(x_text, page_height - 213, disclaimer[:76])
        pdf.drawString(x_text, page_height - 226, "Conceptual drawing only; not construction-ready or code-verified.")
        pdf.showPage()
    pdf.save()
    return stream.getvalue()
