// Entry of the islands bench (tests/e2e/IslandBench.clarity). Nothing 3D is imported here.
import { mount } from '@ozsarman/clarityjs/runtime';
import { IslandBench } from './IslandBench.clarity';
mount(IslandBench, document.getElementById('app'));
