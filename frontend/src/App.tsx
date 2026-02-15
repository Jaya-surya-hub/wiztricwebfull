import React from "react";
import { Outlet } from "react-router-dom";

function App() {
  return (
    <div className="h-screen w-full bg-[#f8fafc]">
      <Outlet />
    </div>
  );
}

export default App;
