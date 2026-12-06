// @clarity-js/gl — Clarity's own 3D renderer. WebGL2, and WebGPU where the browser has it; no dependencies.
//
//   import { Scene, Mesh, Group, PointLight } from '@clarity-js/gl'      // the scene as markup, bound to state
//   import { Node, Geometry, material, Camera } from '@clarity-js/gl'   // or built by hand, shader and all
//
// The renderer (gl.js), the math it needs (math.js), shapes to start from (shapes.js), lights and
// two ready materials (lit.js), the pieces a lens is made of (fx.js), <Scene>, which puts it all
// on Clarity's frame clock, and the components that go inside it (components.js).

export { createRenderer, Geometry, Texture, material, Node, Camera, Skin, feedback, readAttribute } from './gl.js';
export { vec3, quat, mat4 } from './math.js';
export { box, cylinder, cone, sphere, octahedron, torus, lathe, plane, ground, gridLines, normals, translate, scale, rotateX, rotateY, rotateZ, capsule, ring, disc, tube, torusKnot, tetrahedron, icosahedron, dodecahedron, polygon, extrude } from './shapes.js';
export { catmullRom, bezier, polyline, path } from './curves.js';
export { createLights, standard, textured, basic, depthMaterial, LIGHTS, SKIN, POINT_LIGHTS, LAMP_TILES, lampSide, rgb, linear } from './lit.js';
export { lampShadows, lampTiles } from './lamps.js';
export { manyLamps } from './many.js';
export { physical, toon, matcap, normalMaterial, wires } from './surfaces.js';
export { loadGLTF, blendShapes, parseGLB } from './gltf.js';
export { createAnimator, createStateMachine, sample } from './animation.js';
export { createPass, createBloom, createLens, createFeedback, createAutoScale, noise3D, GLSL } from './fx.js';
export { ambientOcclusion, depthOfField, outline, fxaa, taa, grade, lensPass, cubeLUT, loadLUT, LENS_DEPTH , reflections, motionBlur } from './passes.js';
export { raycast } from './pick.js';
export { pointerEvents } from './pointer.js';
export { cascaded } from './cascade.js';
export { createOrbit, Orbit } from './orbit.js';
export { orthographic, createWalk, createFly, createMap, Orthographic, Walk, Fly, MapControls } from './controls.js';
export { createHandle, Handle, drag, Draggable } from './handle.js';
export { boundsOf, createAxes, createGrid, createBounds, createFrustum, createBones, createLamps, Axes, Grid, Bounds, Frustum, Bones, Lamps } from './helpers.js';
export { createQuality } from './quality.js';
export { readFrame, readPixels, packFrame } from './capture.js';
export { Scene, defaultBackend, webgpu, inspectScene } from './Scene.js';
export { Mesh, Group, Primitive, Model, AmbientLight, HemisphereLight, DirectionalLight, PointLight, SpotLight, SHAPES, CASTS } from './components.js';
export { Body, bodyShape } from './body.js';
export { Cloth, SoftBody, clothGeometry } from './cloth.js';
export { Panel, htmlInCanvas, panelTransform } from './panel.js';
export { Decal, createDecal, decalTriangles } from './decal.js';
export { textShape, outlinesOf } from './textshape.js';
export { createVoxels, meshChunk, parseVox, loadVox, Voxels } from './voxel.js';
export { createVoxelLand, createVoxelStream, LAND_BLOCKS } from './voxel-land.js';
export { createNoise } from './noise.js';
export { createTerrain, Terrain, heightsFromPixels, loadHeights } from './terrain.js';
export { createSmoothVoxels, SmoothVoxels, marchCubes } from './smooth.js';
export { sdf, createSDF, SDF } from './sdf.js';
export { readSolid, buildSolid, checkSolid, sectionSolid, clearance, SolidError } from './solid.js';
export { makeVolume, cloudVolume, volumeMaterial, Volume } from './volume.js';
export { parseVDB, vdbVolume, loadVDB, inflate, unblosc } from './vdb.js';
export { makeSplats, parseSplats, loadSplats, sortSplats, Splats } from './splat.js';
export { upscaler } from './upscale.js';
export { createEnvironment, sky, parseHDR, panorama, loadEnvironment, useEnvironment, Environment } from './env.js';
export { createParticles, Particles } from './particles.js';
export { compute } from './compute.js';
export { fluid, fluidCPU, FLUID_GLSL } from './fluid.js';
export { loadTexture, textureSupport, unpackModel, unpackTexture, openPicture } from './pack.js';
export { Island, saveStill } from './island.js';
export { createFont, layoutText, createText, distanceField, Text } from './text.js';
export { createLine, Line } from './lines.js';
export { createSprite, Sprite, SHOWN } from './sprite.js';
export { sheet, player, parseSheet, loadSheet, loadPicture } from './sheet.js';
export { createSprites, Sprites } from './sprites.js';
export { createTilemap, Tilemap, autotile, tileUV, parseTiled, loadTiled } from './tilemap.js';
export { camera2d, Camera2D, createBackdrop, Parallax } from './camera2d.js';
export { clip, levelOf, LOD } from './cut.js';
export { cullCopies, occluders, Culling } from './cull.js';
export { buildClusters, cutOf, CLUSTER } from './clusters.js';
export { createVirtual, VirtualMesh } from './virtual.js';
export { packClusters, loadClusters } from './stream.js';
export { bounce, lightProbes } from './gi.js';
export { bakeLighting, loadBake, lightmapUVs, lightMapped, bakeable } from './bake.js';
export { transparency } from './seethrough.js';
export { glass, refraction } from './glass.js';
export { areaLight, AreaLight, AREA_LIGHTS } from './arealight.js';
export { areaShadows } from './areashadow.js';
export { parseOBJ, parseMTL, parseSTL, parsePLY, loadOBJ, loadSTL, loadPLY, loadDRC, pointsMaterial } from './formats.js';
export { parseKTX2, readKTX2, openKTX2, loadKTX2, useKTX2 } from './ktx2.js';
export { decodeUASTC, packUASTC, bc7UASTC } from './basis.js';
export { decodeETC1S, packETC1S, bcETC1S } from './etc1s.js';
export { unzstd } from './zstd.js';
export { videoTexture } from './video.js';
export { reflectionProbe, ReflectionProbe } from './probe.js';
export { accessible, describeView } from './a11y.js';
export { immersive, XRController, XRHand, XRHitTest, JOINTS } from './xr.js';
export { xrRoom, XRRoom, planeGeometry } from './room.js';
export { xrDepth, XRDepth, depthSensing } from './xrdepth.js';
export { closest, xrTouch, xrGrab, XRTouch, XRGrab } from './touch.js';
