from docx import Document
import io

class DocumentFormatter:
    def __init__(self):
        pass

    def process_document(self, file_content):
        """
        Reads a .docx file and returns a summary or modified version.
        For this prototype, it extracts text and counts words/paragraphs.
        """
        doc = Document(io.BytesIO(file_content))
        
        full_text = []
        for para in doc.paragraphs:
            full_text.append(para.text)
            
        text_content = "\n".join(full_text)
        
        # Mock formatting check (e.g., checking for IEEE headers)
        analysis = {
            "word_count": len(text_content.split()),
            "paragraph_count": len(doc.paragraphs),
            "headers_detected": [p.text for p in doc.paragraphs if p.style.name.startswith('Heading')],
            "suggestions": []
        }
        
        if "Abstract" not in text_content:
            analysis["suggestions"].append("Missing 'Abstract' section.")
        if "Conclusion" not in text_content:
            analysis["suggestions"].append("Missing 'Conclusion' section.")
            
        return analysis

    def format_document(self, file_content):
        """
        Mock function to 'fix' formatting.
        Returns bytes of a new .docx
        """
        doc = Document(io.BytesIO(file_content))
        
        # Example: Force font to Times New Roman
        style = doc.styles['Normal']
        font = style.font
        font.name = 'Times New Roman'
        
        output = io.BytesIO()
        doc.save(output)
        output.seek(0)
        return output.getvalue()
