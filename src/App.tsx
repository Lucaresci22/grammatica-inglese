import { useEffect } from 'react'
import { HashRouter, Route, Routes, useLocation } from 'react-router-dom'
import Layout from './components/Layout'
import Dashboard from './pages/Dashboard'
import Percorso from './pages/Percorso'
import Lezioni from './pages/Lezioni'
import LessonPage from './pages/LessonPage'
import ExercisesPage from './pages/ExercisesPage'
import TestPage from './pages/TestPage'
import Ripasso from './pages/Ripasso'
import Progressi from './pages/Progressi'
import Archivio from './pages/Archivio'
import UpdatePrompt from './components/UpdatePrompt'
import { setStudySection } from './lib/studyTime'

function Tracker() {
  const loc = useLocation()
  useEffect(() => { setStudySection(loc.pathname.split('/')[1] || 'dashboard'); window.scrollTo(0, 0) }, [loc.pathname])
  return null
}

export default function App() {
  return (
    <HashRouter>
      <Tracker />
      <Layout>
        <Routes>
          <Route path="/" element={<Dashboard />} />
          <Route path="/percorso" element={<Percorso />} />
          <Route path="/lezioni" element={<Lezioni />} />
          <Route path="/lezioni/:id" element={<LessonPage />} />
          <Route path="/esercizi" element={<Lezioni mode="exercises" />} />
          <Route path="/esercizi/:id" element={<ExercisesPage />} />
          <Route path="/test" element={<TestPage />} />
          <Route path="/ripasso" element={<Ripasso />} />
          <Route path="/progressi" element={<Progressi />} />
          <Route path="/archivio" element={<Archivio />} />
          <Route path="*" element={<div className="container"><h1>Pagina non trovata</h1></div>} />
        </Routes>
      </Layout>
      <UpdatePrompt />
    </HashRouter>
  )
}
