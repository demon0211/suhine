import React, { useState } from 'react';

const DocumentFormatter = () => {
    const [file, setFile] = useState(null);
    const [status, setStatus] = useState("");
    const [analysis, setAnalysis] = useState(null);

    const handleFileChange = (e) => {
        if (e.target.files) {
            setFile(e.target.files[0]);
            setStatus("");
            setAnalysis(null);
        }
    };

    const handleUpload = async () => {
        if (!file) {
            setStatus("Please select a file first.");
            return;
        }

        setStatus("Uploading and analyzing...");

        const formData = new FormData();
        formData.append("file", file);

        try {
            const response = await fetch("http://localhost:8000/upload-doc", {
                method: "POST",
                body: formData,
            });

            const data = await response.json();

            if (response.ok) {
                setStatus("Analysis Complete!");
                setAnalysis(data.analysis);
            } else {
                setStatus(`Error: ${data.message || "Upload failed"}`);
            }
        } catch (error) {
            setStatus("Error connecting to server.");
            console.error(error);
        }
    };

    return (
        <div style={{ padding: '2rem', maxWidth: '800px', margin: '0 auto' }}>
            <h2 style={{ marginBottom: '2rem', color: '#00f2fe' }}>Automated Research Paper Formatter</h2>

            <div className="card" style={{ textAlign: 'center', border: '2px dashed #334155', cursor: 'pointer' }}>
                <input
                    type="file"
                    accept=".docx"
                    onChange={handleFileChange}
                    style={{ margin: '1rem', color: '#cbd5e1' }}
                />
                <div style={{ margin: '1rem' }}>
                    <button onClick={handleUpload} disabled={!file} style={{ padding: '0.8rem 2rem' }}>
                        Upload & Format
                    </button>
                </div>
            </div>

            {status && <p style={{ marginTop: '1rem', color: status.includes("Error") ? '#ef4444' : '#22c55e' }}>{status}</p>}

            {analysis && (
                <div className="card" style={{ marginTop: '2rem', textAlign: 'left' }}>
                    <h3>Analysis Result</h3>
                    <div className="grid-container">
                        <div className="stat-item">
                            <div className="stat-label">Word Count</div>
                            <div className="stat-value">{analysis.word_count}</div>
                        </div>
                        <div className="stat-item">
                            <div className="stat-label">Paragraphs</div>
                            <div className="stat-value">{analysis.paragraph_count}</div>
                        </div>
                    </div>

                    <h4 style={{ marginTop: '1.5rem' }}>Structure Check</h4>
                    {analysis.suggestions.length > 0 ? (
                        <ul style={{ color: '#fbbf24' }}>
                            {analysis.suggestions.map((s, i) => <li key={i}>{s}</li>)}
                        </ul>
                    ) : (
                        <p style={{ color: '#22c55e' }}>No major structure issues found.</p>
                    )}
                </div>
            )}
        </div>
    );
};

export default DocumentFormatter;
