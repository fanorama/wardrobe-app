import { BrowserRouter, Route, Routes } from 'react-router-dom'
import Home from './pages/Home'
import Wardrobe from './pages/Wardrobe'
import Upload from './pages/Upload'
import Builder from './pages/Builder'
import Result from './pages/Result'

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/wardrobe" element={<Wardrobe />} />
        <Route path="/upload" element={<Upload />} />
        <Route path="/builder" element={<Builder />} />
        <Route path="/result" element={<Result />} />
      </Routes>
    </BrowserRouter>
  )
}
