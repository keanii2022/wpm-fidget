import React from "react";
import WpmFidgetToy from "./wpm-fidget-demo";
import RobotCupGame from "./RobotCupGame";

export default function App() {
  return (
    <div
      className="w-full h-screen flex flex-row items-start justify-center gap-6 p-6 overflow-auto"
      style={{ background: "#120A1C" }}
    >
      <WpmFidgetToy />
      <RobotCupGame />
    </div>
  );
}