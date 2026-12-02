import React, { useState, useRef, useEffect } from "react";
import { Play, Pause } from "lucide-react";

const BARS = new Array(24).fill(0).map((_, i) => 30 + ((i * 29) % 65));

export default function ZukaVoicePlayer({ src, durationHint = 0, onPlayStart }) {
  return null;
}
