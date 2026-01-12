import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { FileText, Clock, Github } from 'lucide-react';

const Navbar: React.FC = () => {
    const location = useLocation();

    return (
        <nav className="bg-white border-b border-slate-200">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                <div className="flex justify-between h-16">
                    <div className="flex">
                        <div className="flex-shrink-0 flex items-center">
                            <Link to="/" className="flex items-center space-x-2">
                                <img src="/chaos-logo.png" alt="CHAOS Moto" className="h-10 w-auto" />
                                <span className="font-bold text-xl text-blue-600 hidden sm:block">CHAOS DTC BILLING SYSTEM</span>
                            </Link>
                        </div>
                        <div className="hidden sm:ml-6 sm:flex sm:space-x-8">
                            <Link
                                to="/"
                                className={`inline-flex items-center px-1 pt-1 border-b-2 text-sm font-medium ${location.pathname === '/' ? 'border-blue-500 text-gray-900' : 'border-transparent text-gray-500 hover:border-gray-300 hover:text-gray-700'}`}
                            >
                                <FileText className="w-4 h-4 mr-2" />
                                Home
                            </Link>
                            <Link
                                to="/history"
                                className={`inline-flex items-center px-1 pt-1 border-b-2 text-sm font-medium ${location.pathname === '/history' ? 'border-blue-500 text-gray-900' : 'border-transparent text-gray-500 hover:border-gray-300 hover:text-gray-700'}`}
                            >
                                <Clock className="w-4 h-4 mr-2" />
                                History
                            </Link>
                        </div>
                    </div>
                </div>
            </div>
        </nav>
    );
}

export default Navbar;
