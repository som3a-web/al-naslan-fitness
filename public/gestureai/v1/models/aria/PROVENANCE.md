# Aria's existing female character

Asset: **Microsoft Rocketbox Female_Adult_01**, an existing textured, rigged adult
female character. This is not the original reference woman or a newly generated
procedural/cartoon placeholder.

Source: https://github.com/microsoft/Microsoft-Rocketbox/tree/0943055db6ec570bcef9f2c8b41c9e5467c808f9/Assets/Avatars/Adults/Female_Adult_01

The upstream README explicitly states that the avatar library's license was
updated to MIT in December 2020. Older research-only announcements do not describe
the current license. MIT permits commercial use, modification and redistribution
with its copyright and permission notice. The complete upstream notice accompanies
this GLB in LICENSE.md. No purchase, account, service terms or reference upload
was involved. No Microsoft endorsement is implied.

Original source creators are the Rocketbox avatar team; Microsoft and facial-rig
contributors are credited in the upstream README. Exact downloaded file hashes
and immutable commit are in tools/avatar/rocketbox-source.json. Conversion is
reproducible using tools/avatar/convert-rocketbox.py and Blender 4.5.3.

Conversion retained existing character geometry, UVs, skinning and 52 authored
ARKit blendshapes. It renamed five bones and facial controls for the existing
renderer, removed redundant facial sets, replaced legacy Max materials with glTF
materials and reduced/embedded textures. It did not create a replacement human,
add reference-image pixels, change the character's face, or synthesize expressions.
The existing shoulder bones were posed into a relaxed stance and exported as the
bind pose. The original full-body mesh is framed chest-up at runtime. The editable converted
Blender project and checksum-verified source files are retained outside Git in
GestureAI-backups/aria-existing-20261118.

Runtime jaw movement follows the currently playing Azure output MediaStream's
audio energy locally. This is approximate lip sync, not phoneme-timed visemes.
Blink, restrained head motion and listening/speaking expressions use the existing
facial rig. Chrome/Edge validation uses local audio and mocked provider transport;
no new live Azure synchronization or human microphone performance is claimed.
