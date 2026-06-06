import './styles.css';
import { mount } from 'clarity-js/runtime';
import { Routes } from 'virtual:clarity-pages';

mount(Routes, document.getElementById('app'));
