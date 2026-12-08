# Veloce model packaging

`veloce.glb` packages the existing optimized `veloce.gltf`, its buffer and its
14 WebP textures into one self-contained binary request. Converted with the
glTF Transform `copy` operation; no geometry simplification or texture
recompression was requested for this conversion.

Both versions retain 97 meshes, 29 materials, 106,724 vertices and 123,151
triangles. The binary file is 3,991,476 bytes. The original optimized source
files remain alongside it for recoverability.

This is a derivative of Car Concept by Eric Chadwick / Darmstadt Graphics Group
GmbH, distributed under Creative Commons Attribution 4.0 International.
Original source, attribution and license details: [model attribution](../car-model-license.md).
Original model: https://github.com/KhronosGroup/glTF-Sample-Assets/tree/main/Models/CarConcept
