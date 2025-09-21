import React from "react";
import bgImage from "./bgc.jpg";
import { useNavigate } from "react-router-dom";
import demoVideo from "./SIH_video.mp4";
function Home() {
  const navigate = useNavigate();

  const handleClick = () => {
    navigate("/SmartTimetableApp");
  };
  return (
    <div
      className="relative min-h-screen w-full bg-cover bg-center p-8 sm:p-16 flex items-center"
      style={{ backgroundImage: `url(${bgImage})` }}
    >
      <div className="container mx-auto">
        <div className="flex flex-col lg:flex-row items-center justify-between gap-12">
          <div className="flex-1 text-center lg:text-left">
            <h1 className="text-5xl md:text-7xl font-bold font-serif text-gray-900 tracking-wider">
              TIME WEAVER
            </h1>
            <p className="mt-4 text-xl md:text-2xl font-semibold text-gray-800  decoration-2 underline-offset-4">
              Weaving classes neatly into your week!
            </p>
            <p className="mt-6 text-lg md:text-xl text-gray-700 leading-relaxed">
              Modern timetable system enhancing efficiency
              <br />
              across Jharkhand's higher education
              <br />
              institutions.
            </p>
            <button
              className="mt-8 px-10 py-3 bg-gray-900 text-white font-bold rounded-lg shadow-xl hover:bg-gray-700 focus:outline-none focus:ring-2 focus:ring-gray-900 focus:ring-opacity-50 transition-all duration-300"
              onClick={handleClick}
            >
              CREATE TIMETABLE
            </button>
          </div>

          <div className="flex-1 mt-10 lg:mt-0 flex justify-center">
            <video
              src={demoVideo}
              autoPlay
              loop
              muted
              alt="Demovideo"
              playsInline
              className="rounded-xl shadow-2xl max-w-full h-auto transform hover:scale-105 transition-transform duration-300"
            />
          </div>
        </div>
      </div>
    </div>
  );
}

export default Home;
