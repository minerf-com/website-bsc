import React from "react";
import { useLottie } from "lottie-react";
import animation from "./animation.json";

const LogoAnimation = () => {
  const options = {
    animationData: animation,
    loop: true
  };

  const { View } = useLottie(options);

  return <div style={{ height: '40px' }}>{View}</div>;
};

export default LogoAnimation;
