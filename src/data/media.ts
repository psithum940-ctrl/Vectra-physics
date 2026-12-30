export const HERO_PHYSICS_LAB = '/src/assets/images/hero_physics_lab_1798638060144.jpg';

export interface SamplePhoto {
  id: string;
  label: string;
  chapterHint: string;
  description: string;
  src: string;
  mimeType: string;
}

export const SAMPLE_PHOTOS: SamplePhoto[] = [
  {
    id: 'sample-projectile',
    label: 'Projectile Motion Notes',
    chapterHint: 'Chapter 02 · Kinematics & Dynamics',
    description: 'Handwritten notebook problem asking for maximum height and horizontal range.',
    src: '/src/assets/images/sample_photo_projectile_1798638061532.jpg',
    mimeType: 'image/jpeg',
  },
  {
    id: 'sample-circuit',
    label: 'DC Circuit Schematic',
    chapterHint: 'Chapter 06 · Electricity & Circuits',
    description: 'Textbook diagram with internal resistance, series resistor, and parallel branch.',
    src: '/src/assets/images/sample_photo_circuit_1798638060116.jpg',
    mimeType: 'image/jpeg',
  },
  {
    id: 'sample-waves',
    label: 'Double-Slit Whiteboard',
    chapterHint: 'Chapter 05 · Waves & Superposition',
    description: 'Classroom board sketch for Young’s double-slit fringe separation calculation.',
    src: '/src/assets/images/sample_photo_waves_1798638059163.jpg',
    mimeType: 'image/jpeg',
  },
];
