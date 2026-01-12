import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { Link } from 'react-router-dom';
import { FileText, CheckCircle, AlertCircle, Loader2, ArrowRight, Download, Trash2 } from 'lucide-react';
import Navbar from './Navbar';

interface Job {
    id: number;
    filename: string;
    status: string;
    created_at: string;
    invoice_number?: string;
    total?: number;
    currency?: string;
    document_date?: string;
    vendor_name?: string;
}

const HistoryScreen: React.FC = () => {
    const [jobs, setJobs] = useState<Job[]>([]);
    const [loading, setLoading] = useState(true);
    const [selectedJobIds, setSelectedJobIds] = useState<number[]>([]);

    const fetchJobs = async () => {
        try {
            const res = await axios.get('http://localhost:8000/api/jobs');
            setJobs(res.data);
        } catch (e) {
            console.error(e);
        } finally {
            setLoading(false);
        }
    }

    useEffect(() => {
        fetchJobs();
    }, []);

    const toggleSelectAll = (checked: boolean) => {
        if (checked) {
            // Select all jobs
            setSelectedJobIds(jobs.map(j => j.id));
        } else {
            // Deselect all
            setSelectedJobIds([]);
        }
    };

    const toggleJobSelection = (jobId: number) => {
        setSelectedJobIds(prev =>
            prev.includes(jobId)
                ? prev.filter(id => id !== jobId)
                : [...prev, jobId]
        );
    };

    const handleExport = async () => {
        try {
            // Build query params
            let url = `http://localhost:8000/api/jobs/export_all`;
            if (selectedJobIds.length > 0 && selectedJobIds.length < jobs.length) {
                // If subset selected, pass IDs
                url += `?ids=${selectedJobIds.join(',')}`;
            }

            const response = await axios.get(url, {
                responseType: 'blob',
            });
            const urlObj = window.URL.createObjectURL(new Blob([response.data]));
            const link = document.createElement('a');
            link.href = urlObj;
            link.setAttribute('download', 'invoices_export.csv');
            document.body.appendChild(link);
            link.click();
            link.remove();
        } catch (error) {
            console.error("Export failed", error);
            alert("Failed to export.");
        }
    };

    const handleDelete = async () => {
        if (!confirm(`Are you sure you want to delete ${selectedJobIds.length} invoice(s)? This cannot be undone.`)) {
            return;
        }

        try {
            await Promise.all(selectedJobIds.map(id => axios.delete(`http://localhost:8000/api/jobs/${id}`)));
            setSelectedJobIds([]);
            fetchJobs(); // Refresh list
        } catch (error) {
            console.error("Delete failed", error);
            alert("Failed to delete some items.");
        }
    };

    const getStatusIcon = (status: string) => {
        switch (status) {
            case 'completed': return <CheckCircle className="w-5 h-5 text-green-500" />;
            case 'failed': return <AlertCircle className="w-5 h-5 text-red-500" />;
            case 'processing': return <Loader2 className="w-5 h-5 text-blue-500 animate-spin" />;
            default: return <div className="w-5 h-5 rounded-full bg-slate-200" />;
        }
    };

    return (
        <div className="min-h-screen bg-slate-50">
            <Navbar />
            <div className="max-w-7xl mx-auto py-10 px-4 sm:px-6 lg:px-8">
                <div className="flex justify-between items-center mb-6">
                    <h1 className="text-2xl font-bold text-slate-900">Extraction History</h1>
                    <div className="flex space-x-3">
                        {selectedJobIds.length > 0 && (
                            <button
                                onClick={handleDelete}
                                className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-red-600 hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500"
                            >
                                <Trash2 className="w-4 h-4 mr-2" />
                                Delete ({selectedJobIds.length})
                            </button>
                        )}
                        <button
                            onClick={handleExport}
                            className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
                        >
                            <Download className="w-4 h-4 mr-2" />
                            {selectedJobIds.length > 0 ? `Export Selected (${selectedJobIds.length})` : 'Export All'}
                        </button>
                    </div>
                </div>

                {loading ? (
                    <div className="flex justify-center py-12">
                        <Loader2 className="w-8 h-8 text-blue-600 animate-spin" />
                    </div>
                ) : (
                    <div className="bg-white shadow overflow-hidden sm:rounded-md">
                        {/* Header for Select All */}
                        <div className="px-4 py-3 bg-gray-50 border-b flex items-center">
                            <input
                                type="checkbox"
                                className="h-4 w-4 text-blue-600 rounded border-gray-300 focus:ring-blue-500 mr-4"
                                checked={jobs.length > 0 && selectedJobIds.length === jobs.length}
                                onChange={(e) => toggleSelectAll(e.target.checked)}
                            />
                            <span className="text-sm font-medium text-gray-700">Select All</span>
                        </div>

                        <ul className="divide-y divide-gray-200">
                            {jobs.map((job) => (
                                <li key={job.id} className="flex items-center hover:bg-gray-50 px-4 py-4 sm:px-6">
                                    <input
                                        type="checkbox"
                                        className="h-4 w-4 text-blue-600 rounded border-gray-300 focus:ring-blue-500 mr-4"
                                        checked={selectedJobIds.includes(job.id)}
                                        onChange={() => toggleJobSelection(job.id)}
                                    />
                                    <Link to={`/jobs/${job.id}`} className="flex-1 block">
                                        <div className="flex items-center justify-between">
                                            <div className="flex items-center truncate">
                                                {getStatusIcon(job.status)}
                                                <div className="ml-3 truncate">
                                                    <p className="font-medium text-blue-600 truncate">{job.filename}</p>
                                                    {job.invoice_number && (
                                                        <p className="text-xs text-slate-500">Inv: {job.invoice_number}</p>
                                                    )}
                                                </div>
                                            </div>
                                            <div className="flex flex-col items-end ml-4">
                                                <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full 
                                                    ${job.status === 'completed' ? 'bg-green-100 text-green-800' :
                                                        job.status === 'failed' ? 'bg-red-100 text-red-800' : 'bg-blue-100 text-blue-800'}`}>
                                                    {job.status}
                                                </span>
                                                {job.total !== undefined && job.total !== null && (
                                                    <span className="text-sm font-semibold text-slate-900 mt-1">
                                                        {new Intl.NumberFormat('en-US', { style: 'currency', currency: job.currency || 'USD' }).format(job.total)}
                                                    </span>
                                                )}
                                            </div>
                                        </div>
                                        <div className="mt-2 sm:flex sm:justify-between">
                                            <div className="sm:flex">
                                                <p className="flex items-center text-sm text-gray-500">
                                                    <FileText className="flex-shrink-0 mr-1.5 h-4 w-4 text-gray-400" />
                                                    Job ID: {job.id}
                                                </p>
                                                {job.vendor_name && (
                                                    <p className="ml-4 text-sm text-gray-500 max-w-[200px] truncate">
                                                        {job.vendor_name}
                                                    </p>
                                                )}
                                            </div>
                                            <div className="mt-2 flex items-center text-sm text-gray-500 sm:mt-0">
                                                <p>
                                                    {job.document_date || new Date(job.created_at).toLocaleDateString()}
                                                </p>
                                            </div>
                                        </div>
                                    </Link>
                                </li>
                            ))}
                        </ul>
                    </div>
                )}
            </div>
        </div>
    );
};


export default HistoryScreen;
