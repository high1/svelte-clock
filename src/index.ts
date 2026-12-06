import { mount } from 'svelte';

import '#src/index.css';
import ClockFace from '#src/ClockFace.svelte';

const app = mount(ClockFace, { target: document.body });

export default app;
