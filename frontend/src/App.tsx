import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import UploadScreen from './components/UploadScreen';
import ReviewScreen from './components/ReviewScreen';

import HistoryScreen from './components/HistoryScreen';

function App() {
  return (
    <Router>
      <Routes>
        <Route path="/" element={<UploadScreen />} />
        <Route path="/history" element={<HistoryScreen />} />
        <Route path="/jobs/:id" element={<ReviewScreen />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Router>
  );
}

export default App;
