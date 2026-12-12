import { useCallback, useEffect, useState } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { analysisApi, getErrorMessage, resumeApi } from './services/api';
import { createEmptyResume } from './utils/resumeHelpers';
import { AuthForm } from './components/AuthForm';
import { Dashboard } from './components/Dashboard';
import { ResumeForm } from './components/ResumeForm';
import { ResumePreview } from './components/ResumePreview';
import { AnalyzerPanel } from './components/AnalyzerPanel';

function Workspace() {
  const { user, loading: authLoading, logout } = useAuth();
  const [activeTab, setActiveTab] = useState('dashboard');
  const [resumes, setResumes] = useState([]);
  const [history, setHistory] = useState([]);
  const [activeResume, setActiveResume] = useState(createEmptyResume);
  const [dataLoading, setDataLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [statusMsg, setStatusMsg] = useState('');

  const loadWorkspaceData = useCallback(async () => {
    if (!user) return;
    setDataLoading(true);
    try {
      const [resumeData, historyData] = await Promise.all([
        resumeApi.list(),
        analysisApi.history()
      ]);
      setResumes(resumeData.resumes || []);
      setHistory(historyData.history || []);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setDataLoading(false);
    }
  }, [user]);

  useEffect(() => {
    loadWorkspaceData();
  }, [loadWorkspaceData]);

  if (authLoading) {
    return <div className="center-screen">Loading ResuMatch AI...</div>;
  }

  if (!user) {
    return <AuthForm />;
  }

  const handleNewResume = () => {
    setError('');
    setStatusMsg('');
    setActiveResume(createEmptyResume());
    setActiveTab('builder');
  };

  const handleEditResume = (resume) => {
    setError('');
    setStatusMsg('');
    setActiveResume(resume);
    setActiveTab('builder');
  };

  const handleSaveResume = async () => {
    setError('');
    setStatusMsg('');
    setSaving(true);
    try {
      if (activeResume._id) {
        const data = await resumeApi.update(activeResume._id, activeResume);
        setActiveResume(data.resume);
        setStatusMsg('Resume updated in MongoDB.');
      } else {
        const data = await resumeApi.create(activeResume);
        setActiveResume(data.resume);
        setStatusMsg('Resume saved to MongoDB.');
      }
      await loadWorkspaceData();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteResume = async (id) => {
    setError('');
    try {
      await resumeApi.remove(id);
      if (activeResume._id === id) {
        setActiveResume(createEmptyResume());
      }
      await loadWorkspaceData();
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  const handleAnalyzeResume = (resume) => {
    setActiveResume(resume);
    setActiveTab('analyzer');
  };

  return (
    <div className="app-shell">
      <header className="topbar no-print">
        <div className="topbar-left">
          <span className="logo-badge">RM</span>
          <strong>ResuMatch AI</strong>
        </div>

        <nav className="nav-tabs">
          <button
            type="button"
            className={activeTab === 'dashboard' ? 'nav-btn active' : 'nav-btn'}
            onClick={() => setActiveTab('dashboard')}
          >
            Dashboard
          </button>
          <button
            type="button"
            className={activeTab === 'builder' ? 'nav-btn active' : 'nav-btn'}
            onClick={() => setActiveTab('builder')}
          >
            Builder &amp; Templates
          </button>
          <button
            type="button"
            className={activeTab === 'analyzer' ? 'nav-btn active' : 'nav-btn'}
            onClick={() => setActiveTab('analyzer')}
          >
            ATS &amp; Job Matcher
          </button>
        </nav>

        <div className="topbar-right">
          <span className="muted small">{user.name}</span>
          <button type="button" className="btn secondary small" onClick={logout}>
            Sign Out
          </button>
        </div>
      </header>

      <main className="main-container">
        {activeTab === 'dashboard' && (
          <Dashboard
            resumes={resumes}
            history={history}
            loading={dataLoading}
            onNewResume={handleNewResume}
            onEditResume={handleEditResume}
            onDeleteResume={handleDeleteResume}
            onAnalyzeResume={handleAnalyzeResume}
          />
        )}

        {activeTab === 'builder' && (
          <div className="builder-split">
            <div className="no-print">
              <ResumeForm
                resume={activeResume}
                onChange={setActiveResume}
                onSave={handleSaveResume}
                onAnalyzeCurrent={() => setActiveTab('analyzer')}
                saving={saving}
                error={error}
                statusMsg={statusMsg}
              />
            </div>
            <ResumePreview
              resume={activeResume}
              onTemplateChange={(tpl) => setActiveResume({ ...activeResume, template: tpl })}
            />
          </div>
        )}

        {activeTab === 'analyzer' && (
          <AnalyzerPanel
            resumes={resumes}
            activeResume={activeResume}
            onAnalysisComplete={loadWorkspaceData}
          />
        )}
      </main>
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <Workspace />
    </AuthProvider>
  );
}
