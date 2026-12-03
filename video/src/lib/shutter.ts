import {createContext, useContext} from 'react';

// With motion blur a frame is the average of several moments over the open shutter (PV.tsx). Random shakes drawn
// per frame would differ between those moments and show twice; this context tells a scene how far a moment lies
// before the frame being made, so a shake can stay fixed for the whole frame.
export const ShutterOffset = createContext(0);

// The frame to seed per-frame random shakes with: the same for every moment of one output frame.
export const useShakeFrame = (frame: number) => frame + useContext(ShutterOffset);

// The same for counters and typed text: a digit or letter read at a moment inside the shutter would smear, so they
// read the time of the output frame.
export const useFrameTime = useShakeFrame;
