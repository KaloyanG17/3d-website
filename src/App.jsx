import { BrowserRouter } from "react-router-dom";
import { useSmoothScroll } from "./hooks/useSmoothScroll";
import { About, Bookshelf, Contact, Experience, Footer, Hero, Lab, Navbar, ScrollGallery, Tech, Works, StarsCanvas } from './components';

const App = () => {
  useSmoothScroll();
  return (
    <BrowserRouter>
      <div className="relative z-0 bg-primary overflow-x-clip">
        <div>
          <Navbar />
          <Hero />
        </div>
        <About />
        <Bookshelf />
        <Experience />
        <Tech />
        <ScrollGallery />
        <Works />
        <Lab />
        <div className="relative z-0">
          <Contact />
          <StarsCanvas />
        </div>
        <Footer />
      </div>
    </BrowserRouter>
  )
}

export default App
