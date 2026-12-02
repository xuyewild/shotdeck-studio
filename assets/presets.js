(() => {
  'use strict';

  function preset(id, title, label, zhLabel, aspect, style, prefix, rows) {
    const shots = rows.map(([name, size, motion, lens, duration, action, dialogue, light, vfx, sound], i) => ({
      id: prefix + '-' + (i + 1), name, size, motion, lens, duration, action, dialogue, light, vfx, sound,
      frame: 'assets/frames/' + prefix + '-' + String(i + 1).padStart(2, '0') + '.svg'
    }));
    return { id, title, label, zhLabel, aspect, style, shots };
  }

  window.ShotDeckPresets = [
    preset('scifi_commercial', 'Ember Protocol', 'Sci-fi commercial', '科幻商业短片', '2.39:1',
      'Near-future industrial science fiction. Tungsten amber against desaturated cyan, graphite surfaces, gentle halation, fine film grain and restrained contrast. Consistent charcoal pressure suit and amber visor.', 'ember', [
      ['First light', 'WS', 'Push-in', '24mm', 4.5, 'A lone technician steps onto a basalt causeway as a vast eclipse ignites beyond the hangar aperture. The technician stops low in the frame, dwarfed by the horizon.', '“We thought the light was gone.”', 'Warm eclipse rim light, cool ambient fill', 'A thin corona gathers intensity behind the rim. Suspended dust drifts across the foreground.', 'Low sub-bass drone, one bootstep, distant metallic resonance.'],
      ['The threshold', 'MS', 'Tracking', '35mm', 3, 'Track behind the technician at shoulder height as they enter a narrow passage. A floor-level amber strip lights one segment at a time ahead of their boots.', '', 'Amber practicals against cool steel walls', 'Three floor panels illuminate in sequence, reflecting on the damp floor.', 'Boot heels on steel followed by a relay click.'],
      ['Reactor core', 'CU', 'Orbit', '50mm', 4, 'A mechanical aperture opens in concentric rings. Move through a shallow arc as the glowing center comes into focus.', '“It was waiting.”', 'Contained amber emission with a narrow cool edge', 'Concentric metal vanes rotate; the orange center rises from a point to a soft disc.', 'Dry servo ticks resolve into a deep harmonic.'],
      ['Contact', 'ECU', 'Static', '85mm', 2.5, 'A gloved hand hesitates a finger-width from a steel rail, then settles against it. The engraved steel edge stays sharp against a diffused background.', '', 'Hard amber rake across steel, negative fill', 'A narrow reflection travels along the chamfer after contact.', 'Glove fabric rub and a single muted contact.'],
      ['Ignition', 'Aerial', 'Orbit', '16mm', 5, 'Look down into the circular chamber as a low vertical column of light rises through successive mechanical rings.', '', 'Self-lit core, smoky amber scattering', 'Light catches each ring from the bottom upward, leaving a short trail in suspended vapor.', 'Three low pulses and a smooth pressure release.'],
      ['A new horizon', 'WS', 'Tracking', '24mm', 5, 'Glide sideways across the causeway as the technician and a second figure stand beneath the fully formed eclipse. Hold on both silhouettes before the cut.', '“Now we build with it.”', 'Backlit silhouettes with a thin warm edge', 'Hold the corona steady and carry faint embers across the lower frame.', 'Open air, a final low chime, then silence.']
    ]),
    preset('vertical_drama', 'Echo at 3:17', 'Vertical mystery drama', '竖屏都市悬疑短剧', '9:16',
      'Restrained urban mystery, lived-in concrete, sickly cyan fluorescents and amber practical lamps. Portrait composition keeps eyes and readable props near the central axis. Maintain the same lead, Mara, in a dark teal coat.', 'echo', [
      ['The last floor', 'MS', 'Tracking', '35mm', 4, 'Follow Mara from behind into a narrow apartment corridor. She stops under the only working light and listens toward the lift.', '', 'Weak amber practical at the end of a cold hall', 'A fluorescent bulb flickers once after she stops.', 'Ventilation hum, distant lift cable.'],
      ['A familiar voice', 'CU', 'Push-in', '50mm', 4, 'The lift speaker addresses Mara by name. Her eyes move first, then her face turns just enough to reveal that she recognizes the voice.', 'Mara: “Who gave you my name?”', 'Cool edge across the near eye, amber bounce on the cheek', '', 'Band-limited speaker hiss; leave a beat before the line.'],
      ['Tomorrow’s message', 'ECU', 'Static', '85mm', 3, 'Mara raises the phone in her left hand. Her thumb stops beneath a voicemail timestamp from tomorrow morning. Hold so the time has a full beat to register.', '', 'Phone glow, subdued reflection on glass', 'Insert the exact timestamp “03:17 / TOMORROW” in post.', 'One short vibration ends abruptly.'],
      ['Floor zero', 'MS', 'Handheld', '35mm', 3.5, 'Mara reaches toward the lowest lift button. It lights before she touches it. Hold on the gap between her fingertip and the panel.', 'Mara: “There’s no basement.”', 'Tungsten spill at waist height, cyan top light', 'The lowest indicator comes on before contact.', 'A delayed chime and a soft contactor buzz.'],
      ['The other Mara', 'CU', 'Static', '85mm', 5, 'Hold close on Mara in the polished door. Her reflection blinks and moves its lips while she remains still.', 'Reflection: “I know. Don’t get in.”', 'Mild cyan reflection, amber spill behind the jaw', 'Set the blink and lip movement on the reflection only.', 'The warning is dry and centered; corridor hum drops.'],
      ['Door open', 'WS', 'Push-in', '24mm', 4.5, 'The doors open onto an unlit shaft. Mara leans back. A pool of light from behind her reaches only as far as the threshold, then cut to black.', '', 'Warm sidelight into near-black negative space', 'Keep the shaft dark and preserve the gap at the edge.', 'Door motor, held breath, hard cut to silence.']
    ]),
    preset('brand_film', 'Forma No. 07', 'Industrial design brand film', '工业设计品牌片', '16:9',
      'Editorial luxury product photography. Blackened aluminum, restrained brass accents, sculpted warm key with slate shadows, measured precise movement and clear material detail. Keep the same dial proportions across every shot.', 'forma', [
      ['The object', 'WS', 'Tracking', '35mm', 4, 'Slide laterally until a desktop instrument resolves in a narrow pool of light against a charcoal set. The front plane stays level.', '', 'Warm strip key with black flags at both sides', 'Preserve true brushed metal anisotropy.', 'Single quiet room tone and a short tonal rise.'],
      ['Knurled edge', 'ECU', 'Push-in', '85mm', 3.5, 'Move toward the machined dial edge as a tight specular line reveals individual grooves.', '', 'Thin warm edge against cool negative fill', 'Hold depth of field on the closest ring of teeth.', 'Fine-textured mechanical brushing.'],
      ['Geometry from above', 'Aerial', 'Orbit', '24mm', 4, 'Orbit overhead through a shallow arc. The center dial remains fixed in frame while the chamfers change from silver to black.', '', 'Broad overhead softbox, brass accents', 'Keep contact shadows consistent through the move.', 'Three subdued percussive beats.'],
      ['Index mark', 'ECU', 'Static', '85mm', 3, 'Hold on the dial index as it rotates a single increment and settles without rebound.', '', 'Hard skimming key, soft reflected fill', 'A narrow highlight catches the index mark at rest.', 'A crisp detent, then decay.'],
      ['Material study', 'CU', 'Tracking', '50mm', 4.5, 'A measured dolly follows the seam between the machined housing and a matte ceramic insert. Focus moves from the seam to the inset dial.', '', 'Warm bounce on metal with soft slate fill', 'Preserve the tonal distinction between metal and ceramic.', 'Quiet granular texture, no music hit.'],
      ['Forma No. 07', 'MS', 'Push-in', '50mm', 5, 'Move in on a centered three-quarter product view. A controlled highlight reaches the dial as the instrument settles into its final pose.', '“Forma No. 07.”', 'Soft key at forty-five degrees and restrained edge light', 'Hold negative space around the product for the title in post.', 'Low sustained tone resolves on the lockup.']
    ])
  ];
})();
