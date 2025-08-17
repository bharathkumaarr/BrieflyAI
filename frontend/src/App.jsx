import { useState, useRef } from 'react';


export default function App() {
    
    const [fileName, setFileName] = useState('');
    const [transcriptContent, setTranscriptContent] = useState('');
    const [customPrompt, setCustomPrompt] = useState('');
    const [summary, setSummary] = useState('');
    const [recipientEmail, setRecipientEmail] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [message, setMessage] = useState({ text: '', type: '' });

    
    const fileInputRef = useRef(null);

    

    
    const showMessage = (text, type) => {
        setMessage({ text, type });
        setTimeout(() => {
            setMessage({ text: '', type: '' });
        }, 5000); 
    };

    const handleFileChange = (event) => {
        const file = event.target.files[0];
        if (!file) return;

        if (file.type === "text/plain") {
            setFileName(`File: ${file.name}`);
            const reader = new FileReader();
            reader.onload = (e) => {
                setTranscriptContent(e.target.result);
            };
            reader.readAsText(file);
        } else {
            showMessage("Please upload a .txt file.", "error");
            setFileName('');
            setTranscriptContent('');

            if (fileInputRef.current) {
                fileInputRef.current.value = '';
            }
        }
    };


    const handleGenerateSummary = async () => {

        const apiKey = import.meta.env.VITE_GEMINI_API_KEY;

        if (!apiKey) {
            showMessage("API Key is missing. Please set it in your .env.local file.", "error");
            console.error("VITE_GEMINI_API_KEY is not set in the environment variables.");
            return;
        }

        if (!transcriptContent) {
            showMessage("Please upload a transcript file first.", "error");
            return;
        }
        if (!customPrompt.trim()) {
            showMessage("Please provide custom instructions.", "error");
            return;
        }

        setIsLoading(true);
        setSummary('');

        try {
            const fullPrompt = `Transcript:\n---\n${transcriptContent}\n---\n\nInstructions: ${customPrompt}`;
            const apiUrl = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-preview-05-20:generateContent?key=${apiKey}`;

            const payload = {
                contents: [{ role: "user", parts: [{ text: fullPrompt }] }]
            };

            const response = await fetch(apiUrl, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
            });

            if (!response.ok) {
                const errorData = await response.json();

                if (response.status === 400) {
                     throw new Error(`API Key may be invalid. Please check your .env.local file. Details: ${errorData.error?.message}`);
                }
                throw new Error(errorData.error?.message || `API request failed with status ${response.status}`);
            }

            const result = await response.json();
            const summaryText = result.candidates?.[0]?.content?.parts?.[0]?.text;

            if (summaryText) {
                setSummary(summaryText.trim());
            } else {
                throw new Error("Invalid response structure from API. The summary might be empty.");
            }

        } catch (error) {
            console.error("Error generating summary:", error);

            showMessage(error.message, "error");
            setSummary("Failed to generate summary. Please check the error message above and the console for details.");
        } finally {
            setIsLoading(false);
        }
    };


    const handleShare = () => {
        if (!recipientEmail.trim()) {
            showMessage("Please enter a recipient's email address.", "error");
            return;
        }
        if (!summary.trim()) {
            showMessage("There is no summary to share.", "error");
            return;
        }

        const subject = "Meeting Summary";
        const body = encodeURIComponent(summary);
        window.location.href = `mailto:${recipientEmail}?subject=${subject}&body=${body}`;
    };

    
    return (
        <div className="bg-gray-100 text-gray-800 min-h-screen font-sans">
            
            {message.text && (
                <div className={`fixed top-5 right-5 text-white py-2 px-4 rounded-lg shadow-md transition-opacity duration-300 ${message.type === 'error' ? 'bg-red-500' : 'bg-green-500'}`}>
                    <p>{message.text}</p>
                </div>
            )}

            <div className="container mx-auto p-4 sm:p-6 lg:p-8 max-w-4xl select-none">
                <header className="text-center mb-8">
                  <h1 className="text-3xl sm:text-4xl font-bold text-blue-600">BrieflyAI</h1>
                    <h1 className="text-xl sm:text-2xl font-bold text-gray-800">AI Meeting Notes Summarizer</h1>
                    <p className="text-md text-gray-800 mt-2">Built by <a href="https://x.com/bharathkumxr" target='_blank' className='underline'>bharathkumar</a></p>
                </header>

                <main className="bg-white p-6 sm:p-8 rounded-2xl shadow-lg">
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                        
                        <div className="space-y-6">
                            <div>
                                <label htmlFor="transcript-upload" className="block text-lg font-semibold text-gray-700 mb-2">1. Upload Transcript</label>
                                <div className="flex items-center justify-center w-full">
                                    <label htmlFor="transcript-upload" className="flex flex-col items-center justify-center w-full h-40 border-2 border-gray-300 border-dashed rounded-lg cursor-pointer bg-gray-50 hover:bg-gray-100 transition">
                                        <div className="flex flex-col items-center justify-center pt-5 pb-6">
                                            <svg className="w-8 h-8 mb-4 text-gray-500" aria-hidden="true" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 20 16"><path stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 13h3a3 3 0 0 0 0-6h-.025A5.56 5.56 0 0 0 16 6.5 5.5 5.5 0 0 0 5.207 5.021C5.137 5.017 5.071 5 5 5a4 4 0 0 0 0 8h2.167M10 15V6m0 0L8 8m2-2 2 2"/></svg>
                                            <p className="mb-2 text-sm text-gray-500"><span className="font-semibold">Click to upload</span> or drag and drop</p>
                                            <p className="text-xs text-gray-500">TXT files only</p>
                                        </div>
                                        <input id="transcript-upload" type="file" className="hidden" accept=".txt" onChange={handleFileChange} ref={fileInputRef} />
                                    </label>
                                </div>
                                <p className="text-sm text-gray-500 mt-2">{fileName}</p>
                            </div>

                            <div>
                                <label htmlFor="custom-prompt" className="block text-lg font-semibold text-gray-700 mb-2">2. Custom Instructions</label>
                                <textarea id="custom-prompt" rows="4" className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition" placeholder="e.g., 'Summarize in bullet points for executives'" value={customPrompt} onChange={(e) => setCustomPrompt(e.target.value)}></textarea>
                            </div>

                            <button onClick={handleGenerateSummary} disabled={isLoading} className="w-full bg-blue-600 text-white font-bold py-3 px-4 rounded-lg hover:bg-blue-700 focus:outline-none focus:ring-4 focus:ring-blue-300 transition-all duration-300 ease-in-out flex items-center justify-center disabled:bg-blue-400 disabled:cursor-not-allowed">
                                <svg className="w-5 h-5 mr-2" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth="1.5" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" d="M9.813 15.904L9 18.75l-.813-2.846a4.5 4.5 0 00-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 003.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 003.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 00-3.09 3.09zM18.259 8.715L18 9.75l-.259-1.035a3.375 3.375 0 00-2.455-2.456L14.25 6l1.036-.259a3.375 3.375 0 002.455-2.456L18 2.25l.259 1.035a3.375 3.375 0 002.456 2.456L21.75 6l-1.035.259a3.375 3.375 0 00-2.456 2.456zM16.898 20.562L16.25 22.5l-.648-1.938a3.375 3.375 0 00-2.684-2.684L11.25 18l1.938-.648a3.375 3.375 0 002.684-2.684L16.75 13.5l.648 1.938a3.375 3.375 0 002.684 2.684L22.5 18l-1.938.648a3.375 3.375 0 00-2.684 2.684z" /></svg>
                                {isLoading ? 'Generating...' : 'Generate Summary'}
                            </button>
                        </div>

                        
                        <div className="space-y-6">
                            <div>
                                <h2 className="text-lg font-semibold text-gray-700 mb-2">3. Generated Summary</h2>
                                <div className="relative w-full h-80 p-3 border border-gray-300 rounded-lg bg-gray-50 overflow-y-auto ">
                                    {isLoading && (
                                        <div className="absolute inset-0 flex items-center justify-center bg-white bg-opacity-75 ">
                                            <div className="border-4 border-gray-200 border-t-blue-500 rounded-full w-10 h-10 animate-spin "></div>
                                        </div>
                                    )}
                                    <textarea className="outline-0 w-full h-full bg-transparent border-none focus:ring-0 resize-none" placeholder="Your summary will appear here..." value={summary} onChange={(e) => setSummary(e.target.value)}></textarea>
                                </div>
                            </div>
                            
                            <div>
                                <label htmlFor="recipient-email" className="block text-lg font-semibold text-gray-700 mb-2">4. Share via Email</label>
                                <div className="flex flex-col sm:flex-row gap-3">
                                    <input type="email" id="recipient-email" className="flex-grow p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500 transition" placeholder="Enter recipient's email" value={recipientEmail} onChange={(e) => setRecipientEmail(e.target.value)} />
                                    <button onClick={handleShare} className="bg-green-600 text-white font-bold py-3 px-6 rounded-lg hover:bg-green-700 focus:outline-none focus:ring-4 focus:ring-green-300 transition-all duration-300 ease-in-out flex items-center justify-center">
                                        <svg className="w-5 h-5 mr-2" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth="1.5" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" d="M6 12L3.269 3.126A59.768 59.768 0 0121.485 12 59.77 59.77 0 013.27 20.876L5.999 12zm0 0h7.5" /></svg>
                                        Share
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>
                </main>
            </div>
        </div>
    );
}