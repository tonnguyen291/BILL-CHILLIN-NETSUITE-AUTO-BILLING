import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import axios from 'axios';
import { Loader2, CheckCircle, AlertTriangle, Download, Save, Plus, Trash2 } from 'lucide-react';
import Navbar from './Navbar';

interface Job {
    id: number;
    filename: string;
    status: string;
}

interface DocumentData {
    id?: number;
    vendor_name?: string;
    document_date?: string;
    invoice_number?: string;
    patient_name?: string;
    total?: number;
    currency?: string;
    confidence?: number;
}

interface LineItem {
    id?: number;
    line_no: number;
    description: string;
    quantity: number;
    unit_price: number;
    amount: number;
}

const ReviewScreen: React.FC = () => {
    const { id } = useParams<{ id: string }>();
    const [job, setJob] = useState<Job | null>(null);
    const [documentData, setDocumentData] = useState<DocumentData | null>(null);
    const [lineItems, setLineItems] = useState<LineItem[]>([]);
    // const [loading, setLoading] = useState(true); // Unused
    const [saving, setSaving] = useState(false);
    const [saveStatus, setSaveStatus] = useState<'idle' | 'success' | 'error'>('idle');

    // Poll for status
    useEffect(() => {
        let interval: ReturnType<typeof setInterval>;
        const fetchStatus = async () => {
            try {
                const res = await axios.get(`http://localhost:8000/api/jobs/${id}`);
                setJob(res.data);
                if (res.data.status === 'completed' || res.data.status === 'failed') {
                    clearInterval(interval);
                    if (res.data.status === 'completed') {
                        fetchData();
                    }
                }
            } catch (e) {
                console.error(e);
            }
        };

        fetchStatus();
        interval = setInterval(fetchStatus, 2000);
        return () => clearInterval(interval);
    }, [id]);

    const fetchData = async () => {
        try {
            const res = await axios.get(`http://localhost:8000/api/jobs/${id}/data`);
            setDocumentData(res.data.document);
            setLineItems(res.data.line_items || []);
        } catch (e) {
            console.error(e);
        } finally {
            setLoading(false);
        }
    };

    const handleSave = async () => {
        setSaving(true);
        setSaveStatus('idle');
        try {
            await axios.put(`http://localhost:8000/api/jobs/${id}/data`, {
                document: documentData,
                line_items: lineItems
            });
            setSaveStatus('success');
        } catch (e) {
            console.error(e);
            setSaveStatus('error');
        } finally {
            setSaving(false);
            setTimeout(() => setSaveStatus('idle'), 3000);
        }
    };

    const handleExport = async () => {
        // Use anchor tag method to force download without popup blockers
        const url = `http://localhost:8000/api/jobs/${id}/export`;
        const link = document.createElement('a');
        link.href = url;
        link.setAttribute('download', `export_${id}.csv`); // Hint to browser
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    }

    const addLineItem = () => {
        setLineItems(prev => [...prev, {
            line_no: prev.length + 1,
            description: '',
            quantity: 1,
            unit_price: 0,
            amount: 0
        }]);
    }

    const removeLineItem = (index: number) => {
        setLineItems(prev => prev.filter((_, i) => i !== index));
    }

    const updateLineItem = (index: number, field: keyof LineItem, value: any) => {
        setLineItems(prev => {
            const newItems = [...prev];
            const item = { ...newItems[index], [field]: value };

            // Auto-calculate amount if qty or price changes
            if (field === 'quantity' || field === 'unit_price') {
                const qty = field === 'quantity' ? value : item.quantity;
                const price = field === 'unit_price' ? value : item.unit_price;
                item.amount = parseFloat((qty * price).toFixed(2));
            }

            newItems[index] = item;
            return newItems;
        });
    }

    if (!job) return <div className="flex h-screen items-center justify-center"><Loader2 className="animate-spin" /></div>;

    if (job.status === 'processing' || job.status === 'pending') {
        return (
            <div className="flex flex-col h-screen bg-slate-50">
                <Navbar />
                <div className="flex-1 flex flex-col items-center justify-center space-y-4">
                    <Loader2 className="w-12 h-12 text-blue-600 animate-spin" />
                    <h2 className="text-xl font-semibold">Extracting Data...</h2>
                    <p className="text-slate-500">This might take a moment.</p>
                </div>
            </div>
        );
    }

    if (job.status === 'failed') {
        return (
            <div className="flex flex-col h-screen bg-slate-50 text-red-600">
                <Navbar />
                <div className="flex-1 flex flex-col items-center justify-center space-y-4">
                    <AlertTriangle className="w-12 h-12" />
                    <h2 className="text-xl font-semibold">Extraction Failed</h2>
                    <p>Could not process this document.</p>
                </div>
            </div>
        );
    }

    const fileUrl = `http://localhost:8000/uploads/${job.filename}`;

    return (
        <div className="flex h-screen flex-col bg-slate-50">
            <Navbar />

            <div className="bg-white border-b flex items-center justify-between px-6 py-3 shadow-sm z-10">
                <div className="flex items-center space-x-2">
                    <div className="flex flex-col">
                        <span className="font-semibold text-slate-800">{job.filename}</span>
                        <span className="text-xs text-slate-500">Job ID: {job.id}</span>
                    </div>
                    <span className="bg-green-100 text-green-700 text-xs px-2 py-0.5 rounded-full font-medium ml-2">Extracted</span>
                </div>
                <div className="flex space-x-3 items-center">
                    {saveStatus === 'success' && <span className="text-green-600 text-sm font-medium flex items-center"><CheckCircle className="w-4 h-4 mr-1" /> Saved</span>}
                    <button
                        onClick={handleExport}
                        className="flex items-center px-3 py-2 text-slate-600 hover:bg-slate-50 rounded-md border text-sm transition-colors">
                        <Download className="w-4 h-4 mr-2" /> Export CSV
                    </button>
                    <button
                        onClick={handleSave}
                        disabled={saving}
                        className="flex items-center px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 text-sm font-medium transition-colors disabled:opacity-50">
                        {saving ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Save className="w-4 h-4 mr-2" />}
                        Save Changes
                    </button>
                </div>
            </div>

            <div className="flex flex-1 overflow-hidden">
                {/* Left: PDF Viewer */}
                <div className="w-1/2 bg-slate-200 border-r relative flex flex-col">
                    <iframe src={fileUrl} className="w-full h-full" title="Document Viewer" />
                </div>

                {/* Right: Data Form */}
                <div className="w-1/2 p-6 overflow-y-auto bg-white">
                    <div className="space-y-6 max-w-2xl mx-auto pb-20">
                        <div className="flex items-center justify-between border-b pb-4">
                            <h3 className="text-lg font-bold text-slate-900">Document Details</h3>
                            <div className="text-sm text-slate-500">Confidence: {Math.round((documentData?.confidence || 0) * 100)}%</div>
                        </div>

                        <div className="grid grid-cols-3 gap-6">
                            <div>
                                <label className="block text-sm font-semibold text-slate-700 mb-1">Vendor Name</label>
                                <input
                                    type="text"
                                    className="w-full border border-slate-300 rounded-md px-3 py-2 text-slate-900 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-shadow"
                                    value={documentData?.vendor_name || ''}
                                    onChange={(e) => setDocumentData(prev => prev ? ({ ...prev, vendor_name: e.target.value }) : null)}
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-semibold text-slate-700 mb-1">Date</label>
                                <input
                                    type="text"
                                    className="w-full border border-slate-300 rounded-md px-3 py-2 text-slate-900 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-shadow"
                                    value={documentData?.document_date || ''}
                                    onChange={(e) => setDocumentData(prev => prev ? ({ ...prev, document_date: e.target.value }) : null)}
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-semibold text-slate-700 mb-1">Invoice #</label>
                                <input
                                    type="text"
                                    className="w-full border border-slate-300 rounded-md px-3 py-2 text-slate-900 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-shadow"
                                    value={documentData?.invoice_number || ''}
                                    onChange={(e) => setDocumentData(prev => prev ? ({ ...prev, invoice_number: e.target.value }) : null)}
                                />
                            </div>
                        </div>

                        <div className="grid grid-cols-1 gap-6">
                            <div>
                                <label className="block text-sm font-semibold text-slate-700 mb-1">Patient Name</label>
                                <input
                                    type="text"
                                    className="w-full border border-slate-300 rounded-md px-3 py-2 text-slate-900 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-shadow"
                                    value={documentData?.patient_name || ''}
                                    placeholder="e.g. LANDON HUNTER 730062"
                                    onChange={(e) => setDocumentData(prev => prev ? ({ ...prev, patient_name: e.target.value }) : null)}
                                />
                            </div>
                        </div>

                        <div className="grid grid-cols-3 gap-6">
                            <div>
                                <label className="block text-sm font-semibold text-slate-700 mb-1">Total</label>
                                <input
                                    type="number"
                                    className="w-full border border-slate-300 rounded-md px-3 py-2 text-slate-900 font-bold focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-shadow"
                                    value={documentData?.total || ''}
                                    onChange={(e) => setDocumentData(prev => prev ? ({ ...prev, total: parseFloat(e.target.value) }) : null)}
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-semibold text-slate-700 mb-1">Currency</label>
                                <input
                                    type="text"
                                    className="w-full border border-slate-300 rounded-md px-3 py-2 text-slate-900 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-shadow"
                                    value={documentData?.currency || ''}
                                    onChange={(e) => setDocumentData(prev => prev ? ({ ...prev, currency: e.target.value }) : null)}
                                />
                            </div>
                        </div>

                        <div className="pt-8">
                            <div className="flex items-center justify-between mb-4">
                                <h3 className="text-lg font-bold text-slate-900">Line Items</h3>
                                <button onClick={addLineItem} className="text-sm text-blue-600 hover:text-blue-800 font-medium flex items-center">
                                    <Plus className="w-4 h-4 mr-1" /> Add Item
                                </button>
                            </div>

                            <div className="border rounded-lg overflow-hidden">
                                <table className="w-full text-sm text-left">
                                    <thead className="bg-slate-50 text-slate-500 font-medium border-b">
                                        <tr>
                                            <th className="px-4 py-3 w-10">#</th>
                                            <th className="px-4 py-3">Description</th>
                                            <th className="px-4 py-3 w-20 text-right">Qty</th>
                                            <th className="px-4 py-3 w-24 text-right">Price</th>
                                            <th className="px-4 py-3 w-24 text-right">Amount</th>
                                            <th className="px-4 py-3 w-10"></th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-100">
                                        {lineItems.map((item, idx) => (
                                            <tr key={idx} className="hover:bg-slate-50 group">
                                                <td className="px-4 py-2 text-slate-400">{idx + 1}</td>
                                                <td className="px-4 py-3">
                                                    <input
                                                        className="w-full bg-transparent border-none p-0 focus:ring-0 text-slate-900 font-bold"
                                                        value={item.description || ''}
                                                        onChange={(e) => updateLineItem(idx, 'description', e.target.value)}
                                                        placeholder="Description"
                                                    />
                                                    <span className="text-xs text-slate-400 font-medium mt-0.5 block">Item #{item.line_no}</span>
                                                </td>
                                                <td className="px-4 py-2 text-right">
                                                    <input
                                                        type="number"
                                                        className="w-full bg-transparent border-none p-0 focus:ring-0 text-right text-slate-600"
                                                        value={item.quantity || ''}
                                                        onChange={(e) => updateLineItem(idx, 'quantity', parseFloat(e.target.value))}
                                                    />
                                                </td>
                                                <td className="px-4 py-2 text-right">
                                                    <input
                                                        type="number"
                                                        className="w-full bg-transparent border-none p-0 focus:ring-0 text-right text-slate-600"
                                                        value={item.unit_price || ''}
                                                        onChange={(e) => updateLineItem(idx, 'unit_price', parseFloat(e.target.value))}
                                                    />
                                                </td>
                                                <td className="px-4 py-2 text-right">
                                                    <input
                                                        type="number"
                                                        className="w-full bg-transparent border-none p-0 focus:ring-0 text-right text-slate-900 font-medium"
                                                        value={item.amount || ''}
                                                        onChange={(e) => updateLineItem(idx, 'amount', parseFloat(e.target.value))}
                                                    />
                                                </td>
                                                <td className="px-4 py-2 text-center">
                                                    <button
                                                        onClick={() => removeLineItem(idx)}
                                                        className="text-slate-400 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-opacity">
                                                        <Trash2 className="w-4 h-4" />
                                                    </button>
                                                </td>
                                            </tr>
                                        ))}
                                        {lineItems.length === 0 && (
                                            <tr>
                                                <td colSpan={6} className="px-4 py-8 text-center text-slate-400 italic">
                                                    No line items extracted. Add one manually.
                                                </td>
                                            </tr>
                                        )}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default ReviewScreen;
