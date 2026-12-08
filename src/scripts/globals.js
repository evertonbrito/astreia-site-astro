/* Libraries from npm, exposed as globals for the page scripts. */
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';
import { Flip } from 'gsap/Flip';
import { Draggable } from 'gsap/Draggable';
import { InertiaPlugin } from 'gsap/InertiaPlugin';
import { ScrambleTextPlugin } from 'gsap/ScrambleTextPlugin';
import { CustomEase } from 'gsap/CustomEase';
import Lenis from 'lenis';

Object.assign(window, { gsap, ScrollTrigger, SplitText, Flip, Draggable, InertiaPlugin, ScrambleTextPlugin, CustomEase, Lenis });
