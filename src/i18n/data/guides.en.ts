// 種目の解説の訳（英語）。形と鍵の決まりは ./types.ts。

import type { GuideText } from './types'

export const GUIDES: Record<string, GuideText> = {
  // --- 胸 ---
  ベンチプレス: {
    steps: [
      'Lie on your back on the bench with your eyes directly under the bar. Retract and depress your shoulder blades and lift your chest.',
      'Grip the bar about 1.5 times shoulder width, unrack it, and hold it directly over your shoulders.',
      'Lower the bar slowly toward a point just above the bottom of your sternum. Keep your forearms vertical.',
      'Once the bar lightly touches your chest, drive your feet into the floor and press it back to the start.',
    ],
    tips: [
      'Keep your shoulder blades pinned back throughout. Letting your shoulders shrug up makes them easy to injure.',
      'Keep your hips on the bench. Use safety bars or a spotter for heavy weights.',
    ],
  },
  インクラインベンチプレス: {
    steps: [
      'Set the bench to 30–45 degrees and sit down. Retract your shoulder blades and lift your chest.',
      'Grip the bar slightly wider than shoulder width, unrack it, and hold it directly over your shoulders.',
      'Lower the bar toward a point just below your collarbones.',
      'Focus on your upper chest and press straight up.',
    ],
    tips: [
      'Too steep an angle turns it into a shoulder exercise. Start at 30 degrees.',
      "Don't flare your elbows too wide. Keep your forearms vertical.",
    ],
  },
  デクラインベンチプレス: {
    steps: [
      'Lie on your back on a head-down bench with your feet secured.',
      'Grip the bar slightly wider than shoulder width, unrack it, and hold it directly over your chest.',
      'Lower the bar toward your lower chest, and press it up once it touches.',
    ],
    tips: [
      'Blood rushes to your head easily, so sit up to rest between sets.',
      "Don't let the bar path drift toward your face. A spotter adds peace of mind.",
    ],
  },
  ダンベルプレス: {
    steps: [
      'Sit with the dumbbells resting on your knees, then lie back and hold them beside your chest.',
      'Retract your shoulder blades, lift your chest, and press the dumbbells up directly over your shoulders.',
      'Lower them slowly to the sides of your chest, letting your elbows travel out and down at an angle.',
      'Once your chest is fully stretched, press up in an arc.',
    ],
    tips: [
      "The advantage over a barbell is the deeper range of motion. Don't bounce out of the bottom.",
      "Don't clank the dumbbells together at the top.",
    ],
  },
  インクラインダンベルプレス: {
    steps: [
      'Set the bench to 30–45 degrees, sit down, and hold the dumbbells beside your shoulders.',
      'Keeping your chest up, press the dumbbells up directly over your shoulders.',
      'Lower them slowly, feeling the stretch in your upper chest.',
    ],
    tips: [
      "Don't over-arch your lower back. Keep your hips and upper back on the bench.",
      "Don't let your elbows drift in front of your shoulders.",
    ],
  },
  デクラインダンベルプレス: {
    steps: [
      'Secure your feet on a head-down bench and lie back holding the dumbbells beside your chest.',
      'Press the dumbbells up directly over your chest.',
      'Lower them slowly to the sides of your lower chest.',
    ],
    tips: ['Getting into and out of position with dumbbells is tricky. Start with a light weight.'],
  },
  スミスマシンベンチプレス: {
    steps: [
      'Position the bench so the bar comes down just above the bottom of your sternum, then lie back.',
      'Retract your shoulder blades, lift your chest, grip the bar, and unhook it.',
      'Lower it until it touches your chest, then press up. When finished, rotate your wrists to re-hook the bar.',
    ],
    tips: [
      'The bar path is fixed, so set the bench position first.',
      'Set the safety stops just slightly below chest height.',
    ],
  },
  スミスマシンインクラインプレス: {
    steps: [
      'Set the bench to 30–45 degrees and position it so the bar comes down just below your collarbones.',
      'Lift your chest, grip the bar, and unhook it.',
      'Lower it to just below your collarbones and press up with your upper chest.',
    ],
    tips: ["Moving the bench forward or back changes what you feel. Avoid any position that hurts your shoulders."],
  },
  チェストプレス: {
    steps: [
      'Adjust the seat height so the handles are at chest height.',
      'Sit with your back against the pad, lift your chest, and grip the handles.',
      'Press out until your elbows are just short of lockout.',
      'Return slowly until you feel a stretch in your chest.',
    ],
    tips: [
      "Don't shrug. Keep your shoulder blades retracted as you press.",
      "Don't let the weight drop on the way back.",
    ],
  },
  インクラインチェストプレス: {
    steps: [
      'Adjust the seat so the handles are level with your upper chest.',
      'Keep your back against the pad, lift your chest, and press up and out at an angle.',
      'Return slowly until you feel a stretch in your upper chest.',
    ],
    tips: ["Don't let your back come off the pad."],
  },
  チェストフライ: {
    steps: [
      'Adjust the seat so the handles are at chest height.',
      'Sit with your back against the pad, lift your chest, and grip the handles with a slight bend in your elbows.',
      'Bring your hands together in front of your chest as if hugging a large tree.',
      'Open your arms slowly until you feel a stretch in your chest.',
    ],
    tips: [
      "Keep your elbow angle fixed. Bending and straightening them turns it into a press.",
      "Don't open so far that the front of your shoulders hurts.",
    ],
  },
  ダンベルフライ: {
    steps: [
      'Lie back holding the dumbbells directly over your chest, palms facing each other.',
      'Keeping a slight bend in your elbows, open your arms out to the sides in an arc.',
      'Once your chest is fully stretched, return along the same path to above your chest.',
    ],
    tips: [
      'Use a lighter weight than for presses. Going too heavy strains the elbows and shoulders.',
      "Only go as deep as you can without shoulder pain.",
    ],
  },
  インクラインダンベルフライ: {
    steps: [
      'Set the bench to about 30 degrees and hold the dumbbells directly over your shoulders.',
      'Keeping a slight bend in your elbows, open your arms out to the sides.',
      'Once you feel your upper chest stretch, return along the same path.',
    ],
    tips: ["Don't let your elbows drop too far below your shoulders."],
  },
  ケーブルクロスオーバー: {
    steps: [
      'Set the pulleys high, take a handle in each hand, and step one pace forward from the center of the machine.',
      'Lean your torso slightly forward, bend your elbows a little, and lift your chest.',
      'Bring your hands together diagonally downward in front of your navel.',
      'Return slowly until you feel a stretch in your chest.',
    ],
    tips: [
      'Pausing for one second with your hands together makes it more effective.',
      "Don't rock your body to use momentum.",
    ],
  },
  ローケーブルクロスオーバー: {
    steps: [
      'Set the pulleys low, take a handle in each hand, and step one pace forward.',
      'With a slight bend in your elbows, scoop your hands up and together in front of your face.',
      'Return slowly to the start.',
    ],
    tips: ["Don't shrug. Think about lifting with your upper chest."],
  },
  ディップス: {
    steps: [
      'Grip the parallel bars, lift yourself up, and support your weight with straight arms.',
      'Lean your torso slightly forward and bend your elbows to lower your body.',
      'Once your upper arms are about parallel to the floor, press back up.',
    ],
    tips: [
      'Leaning forward targets the chest more; staying upright targets the triceps more.',
      'Going too deep can injure your shoulders. Stay within a pain-free range.',
    ],
  },
  腕立て伏せ: {
    steps: [
      'Place your hands slightly wider than shoulder width and form a straight line from head to heels.',
      'Bend your elbows and lower until your chest is just above the floor.',
      'Push back up, keeping your body in a straight line.',
    ],
    tips: ["Don't arch your lower back or pike your hips up.", "If it's too hard, do them from your knees."],
  },
  デクラインプッシュアップ: {
    steps: [
      'Put your feet on a bench or box and place your hands on the floor slightly wider than shoulder width.',
      'Keeping your body in a straight line, lower your chest toward the floor.',
      'Push back up to the start.',
    ],
    tips: [
      'The higher the box, the more load on your upper chest and shoulders.',
      'Brace your abs so your hips don\'t sag.',
    ],
  },
  インクラインプッシュアップ: {
    steps: [
      'Place your hands on a bench or box and form a straight line with your body.',
      'Bend your elbows and bring your chest toward the bench.',
      'Push back up to the start.',
    ],
    tips: ['The higher the surface, the easier it gets. Good practice for regular push-ups.'],
  },
  ダンベルプルオーバー: {
    steps: [
      'Lie on your back on the bench and hold one dumbbell with both hands directly over your chest.',
      'Keeping a slight bend in your elbows, lower it slowly behind your head.',
      'Once you feel a stretch in your chest and under your arms, return along the same path to above your chest.',
    ],
    tips: ['Match the depth to your shoulder mobility and never force it.', "Don't over-arch your lower back."],
  },

  // --- 背中 ---
  デッドリフト: {
    steps: [
      'Stand with your feet hip-width apart and the bar directly over the middle of your feet.',
      'Push your hips back and squat down, gripping the bar at shoulder width with your shins touching it.',
      'Lift your chest, keep your back straight, and stand up by pushing the floor away. Keep the bar close to your body.',
      'Once upright, push your hips back and lower the bar along the same path.',
    ],
    tips: [
      "Don't round your back. If it rounds, the weight is too heavy.",
      "Don't lean back at the top. Stop when you're standing tall.",
    ],
  },
  スモウデッドリフト: {
    steps: [
      'Take a stance 1.5–2 times shoulder width with your toes pointed out.',
      'Squat down with your knees pushed out over your toes and grip the bar inside your legs.',
      'Lift your chest and stand up as if spreading the floor apart with your feet.',
      'Lower the bar along the same path.',
    ],
    tips: ["Don't let your knees cave in.", 'Keep your torso more upright than in a conventional deadlift.'],
  },
  ハーフデッドリフト: {
    steps: [
      'Set the safety bars at about knee height and rest the bar on them.',
      'Grip the bar with a straight back and drive your hips forward to stand tall.',
      'Keeping your back position, lower the bar back to the safeties.',
    ],
    tips: ['The shorter range of motion lets you handle heavier weights. Use straps if your grip gives out first.'],
  },
  懸垂: {
    steps: [
      'Hang from the bar with an overhand grip slightly wider than shoulder width.',
      'Lift your chest and pull yourself up by driving your elbows down toward your hips.',
      'Once your chin clears the bar, lower slowly until your elbows are straight.',
    ],
    tips: [
      "Don't pull with your arms alone. Depress your shoulder blades first, then pull.",
      "Don't use momentum. If you can't do reps yet, practice just the lowering phase.",
    ],
  },
  逆手懸垂: {
    steps: [
      'Hang from the bar with an underhand grip (palms facing you) at shoulder width.',
      'Pull yourself up as if bringing your chest to the bar.',
      'Once your chin clears the bar, lower slowly.',
    ],
    tips: [
      'It uses more biceps than the overhand grip, so reps come more easily.',
      "Don't fully relax your shoulders at the bottom.",
    ],
  },
  ラットプルダウン: {
    steps: [
      'Secure your thighs under the pad and grip the bar about 1.5 times shoulder width.',
      'Lift your chest and lean back just slightly.',
      'Pull the bar down to about your collarbones by driving your elbows toward your hips.',
      'Return slowly, feeling your back stretch.',
    ],
    tips: [
      "Don't lean far back and use momentum.",
      "Don't shrug. Depress your shoulder blades first, then pull.",
    ],
  },
  ビハインドネックプルダウン: {
    steps: [
      'Secure your thighs under the pad and grip the bar with a wide grip.',
      'Keeping your torso upright, pull the bar down behind your head.',
      'Once it reaches about the base of your neck, return slowly.',
    ],
    tips: [
      'Easy to get hurt if your shoulders are stiff. If it hurts, switch to pulling in front.',
      "Don't jut your head forward.",
    ],
  },
  リバースグリップラットプルダウン: {
    steps: [
      'Sit down and grip the bar underhand at shoulder width.',
      'Lift your chest and pull the bar to your upper chest, driving your elbows down to your sides.',
      'Return slowly.',
    ],
    tips: ['Tends to hit the lower lats and biceps.'],
  },
  ベントオーバーロウ: {
    steps: [
      'Stand gripping the bar at shoulder width, bend your knees slightly, and hinge your torso forward to about 45 degrees.',
      'Keeping your back straight, row the bar toward your navel.',
      'Once your shoulder blades are fully squeezed together, lower slowly.',
    ],
    tips: [
      "Don't stand up to use momentum.",
      'If your back rounds, reduce the weight. Use a belt if your lower back is a concern.',
    ],
  },
  ワンハンドダンベルロウ: {
    steps: [
      'Place one hand and one knee on the bench with your back parallel to the floor.',
      'Hold a dumbbell in the other hand and pull your elbow up toward your hip.',
      'Once your shoulder blade is retracted, lower slowly until your arm is straight.',
    ],
    tips: ["Don't twist your body to pull.", 'Pull your elbow toward your hip, not straight up.'],
  },
  シーテッドロウ: {
    steps: [
      'Sit with your feet on the platform, knees slightly bent, and grip the handle.',
      'Sit tall and lift your chest.',
      'Drive your elbows back and pull the handle to your navel.',
      'Return slowly until you feel your back stretch.',
    ],
    tips: ["Don't swing your torso back and forth.", 'Squeeze your shoulder blades together at the end of the pull.'],
  },
  マシンロウ: {
    steps: [
      'Adjust the seat so your chest is against the pad and you can reach the handles with straight arms.',
      'Lift your chest and drive your elbows back.',
      'Once your shoulder blades are retracted, return slowly.',
    ],
    tips: ["Don't let your chest come off the pad."],
  },
  Tバーロウ: {
    steps: [
      'Straddle the bar, bend your knees slightly, hinge forward, and grip the handle.',
      'Keeping your back straight, pull the handle toward your lower chest.',
      'Once your shoulder blades are retracted, lower slowly.',
    ],
    tips: ["Keep your torso angle fixed.", "Use a weight you can handle without rounding your lower back."],
  },
  インバーテッドロウ: {
    steps: [
      'Lie face-up under a bar set at hip height and grip it slightly wider than shoulder width.',
      'Keeping your body in a straight line, pull your chest to the bar.',
      'Slowly straighten your arms to return.',
    ],
    tips: ['The higher the bar, the easier it gets.', "Don't let your hips sag."],
  },
  ストレートアームプルダウン: {
    steps: [
      'Attach a bar to a high pulley, grip it at shoulder width, and step back one pace.',
      'Lean your torso slightly forward and, keeping your elbows straight, pull the bar down to your thighs.',
      'Return slowly until you feel your lats stretch.',
    ],
    tips: [
      'Bending your elbows turns it into a triceps exercise.',
      'Use a light weight and feel your back doing the work.',
    ],
  },
  シュラッグ: {
    steps: [
      'Stand tall holding dumbbells (or a barbell).',
      'Keeping your arms straight, shrug your shoulders up toward your ears.',
      'Pause for one second at the top, then lower slowly.',
    ],
    tips: ["Don't roll your shoulders. Go straight up and straight down.", "Don't bend your elbows and lift with your arms."],
  },
  バックエクステンション: {
    steps: [
      'Adjust the pad so it sits at about your pelvis, and secure your feet.',
      'Keeping your back straight, lower your torso forward.',
      'Raise yourself until your body forms a straight line.',
    ],
    tips: ["Don't hyperextend at the top.", 'Move slowly without swinging.'],
  },
  グッドモーニング: {
    steps: [
      'Rest the bar on your shoulders and stand with your feet shoulder-width apart.',
      'With a slight knee bend and a straight back, push your hips back and hinge your torso forward.',
      'Once you feel your hamstrings stretch, drive your hips forward to stand up.',
    ],
    tips: ['Start light. A rounded back makes it easy to hurt your lower back.'],
  },
  フェイスプル: {
    steps: [
      'Attach a rope to a pulley at face height, grip it with both hands, and step back one pace.',
      'Pull the rope toward your face while flaring your elbows out at shoulder height.',
      'At the end of the pull, return slowly.',
    ],
    tips: ['Use a light weight and feel the backs of your shoulders working.', "Don't lean back to pull."],
  },

  // --- 肩 ---
  ショルダープレス: {
    steps: [
      'Grip the bar slightly wider than shoulder width and stand with it resting above your collarbones.',
      'Brace your abs and glutes, and press the bar straight overhead.',
      'Once your elbows lock out, lower slowly to above your collarbones.',
    ],
    tips: ["Don't arch your lower back to press.", 'Tuck your chin to get your face out of the way as the bar passes.'],
  },
  ダンベルショルダープレス: {
    steps: [
      'Sit on a bench with an upright backrest and hold the dumbbells beside your ears.',
      'Press the dumbbells overhead.',
      'Lower them slowly to ear height.',
    ],
    tips: ['Keep your forearms vertical.', 'Keep your back against the backrest so your lower back doesn\'t arch.'],
  },
  マシンショルダープレス: {
    steps: [
      'Adjust the seat so the handles are at shoulder height.',
      'Keep your back against the pad and press the handles overhead.',
      'Return slowly to shoulder height.',
    ],
    tips: ["Don't shrug.", "Don't rest at full lockout."],
  },
  アーノルドプレス: {
    steps: [
      'Hold the dumbbells in front of your chest with your palms facing you.',
      'Rotate your wrists as you flare your elbows out and press overhead. At the top your palms face forward.',
      'Reverse the movement to return to the front of your chest.',
    ],
    tips: ['Use a lighter weight than for a regular press.', 'Rotate smoothly in one continuous motion.'],
  },
  バックプレス: {
    steps: [
      'Grip the bar with a wide grip and hold it behind your neck.',
      'Press it straight overhead.',
      'Lower it slowly to about ear level.',
    ],
    tips: [
      'Easy to get hurt if your shoulders are stiff. If it hurts, press in front instead.',
      "Don't lower it too far.",
    ],
  },
  サイドレイズ: {
    steps: [
      'Stand holding the dumbbells at your sides with a slight bend in your elbows.',
      'Raise your arms straight out to the sides, leading with your elbows.',
      'Once they reach shoulder height, lower slowly.',
    ],
    tips: [
      "Don't shrug. If you're shrugging, it's too heavy.",
      "Don't use momentum. Use a light weight with careful form.",
    ],
  },
  フロントレイズ: {
    steps: [
      'Stand holding the dumbbells in front of your thighs.',
      'Keeping a slight bend in your elbows, raise your arms in front of you.',
      'Once they reach shoulder height, lower slowly.',
    ],
    tips: ["Don't lean back."],
  },
  リアレイズ: {
    steps: [
      'Sit on the end of a bench and hinge forward, bringing your torso toward your thighs.',
      'Hold the dumbbells below your knees and, with a slight bend in your elbows, raise them out to the sides.',
      'Once they reach shoulder height, lower slowly.',
    ],
    tips: [
      'Squeezing your shoulder blades too much shifts the work to your traps. Think about swinging your arms out wide.',
      'Use a light weight.',
    ],
  },
  リアデルトフライ: {
    steps: [
      'Sit facing the pad of the machine and adjust it so the handles are at shoulder height.',
      'Keeping a slight bend in your elbows, open both arms backward.',
      'Once they are level with your body, return slowly.',
    ],
    tips: ["Keep your chest on the pad.", "Don't shrug."],
  },
  アップライトロウ: {
    steps: [
      'Stand gripping the bar slightly narrower than shoulder width.',
      'Pull the bar up along your body, flaring your elbows out.',
      'Once your elbows reach shoulder height, lower slowly.',
    ],
    tips: [
      'Raising your elbows well above your shoulders makes shoulder injury more likely.',
      'A wider grip reduces stress on the shoulders.',
    ],
  },
  パイクプッシュアップ: {
    steps: [
      'From a push-up position, raise your hips high so your body forms an inverted V.',
      'Bend your elbows and bring the top of your head down to just in front of your hands.',
      'Push back up to the start.',
    ],
    tips: ['Putting your feet on a box increases the load. The photo shows the advanced version, the handstand push-up.'],
  },

  // --- 腕 ---
  アームカール: {
    steps: [
      'Stand gripping the bar at shoulder width with your palms facing forward.',
      'Keeping your elbows fixed at your sides, curl the bar up toward your shoulders.',
      'Squeeze your biceps at the top, then lower slowly.',
    ],
    tips: ["Don't lean back and use momentum to lift.", "Stay under control on the way down too."],
  },
  ダンベルカール: {
    steps: [
      'Stand holding the dumbbells at your sides.',
      'Keeping your elbows fixed, curl up while turning your palms to face up.',
      'Lower slowly.',
    ],
    tips: [
      'Twisting your pinky side up makes the biceps contract harder.',
      "Don't let your elbows drift forward.",
    ],
  },
  EZバーカール: {
    steps: [
      'Grip the angled part of the EZ bar so your palms face diagonally inward.',
      'Keeping your elbows fixed at your sides, curl the bar up.',
      'Lower slowly.',
    ],
    tips: ['Easier on the wrists than a straight bar.'],
  },
  ハンマーカール: {
    steps: [
      'Hold the dumbbells at your sides with your palms facing each other.',
      'Without changing your wrist position, bend your elbows to lift.',
      'Lower slowly.',
    ],
    tips: ['Works the forearms and the outer upper arm.', 'Keep your elbows fixed.'],
  },
  インクラインダンベルカール: {
    steps: [
      'Set the bench to 45–60 degrees, sit back, and let your arms hang straight down.',
      'Without moving your elbows, curl the dumbbells up.',
      'Lower slowly until your arms are straight.',
    ],
    tips: [
      'You start with the biceps in a stretched position, so use a lighter weight.',
      "Don't let your shoulders roll forward.",
    ],
  },
  プリーチャーカール: {
    steps: [
      'Rest your armpits on the pad with your whole upper arm against it.',
      'Grip the bar and bend your elbows to curl it up.',
      'Lower slowly to just short of full elbow extension.',
    ],
    tips: [
      'Fully straightening your elbows at the bottom makes elbow injury more likely.',
      "Don't lift your hips to use momentum.",
    ],
  },
  コンセントレーションカール: {
    steps: [
      'Sit on a bench with your legs apart and brace the elbow of your dumbbell arm against your inner thigh.',
      'Keeping your elbow fixed, curl the dumbbell toward your shoulder.',
      'Lower slowly.',
    ],
    tips: ["Don't rock your torso.", 'Pause for one second at the top and squeeze.'],
  },
  ケーブルカール: {
    steps: [
      'Attach a bar to a low pulley and stand gripping it with your palms facing up.',
      'Keeping your elbows fixed at your sides, curl the bar up.',
      'Lower slowly.',
    ],
    tips: ['The advantage is constant tension throughout the movement.'],
  },
  リバースカール: {
    steps: [
      'Stand gripping the bar at shoulder width with the backs of your hands facing forward.',
      'Keeping your elbows fixed, curl the bar up.',
      'Lower slowly.',
    ],
    tips: ['Use a lighter weight than for a regular curl.', "Don't bend your wrists back."],
  },
  リストカール: {
    steps: [
      'Rest your forearms on a bench or your thighs with your hands hanging off the edge.',
      'Grip the bar with your palms facing up and curl it using only your wrists.',
      'Lower slowly.',
    ],
    tips: [
      "Keep your forearms down.",
      'With the backs of your hands facing up, it works the opposite side of the forearm.',
    ],
  },
  グリッパー: {
    steps: [
      'Place the gripper in the middle of your palm and grip it.',
      'Squeeze until it closes completely.',
      'Open it slowly.',
    ],
    tips: ['Choose a strength you can fully close.'],
  },
  トライセプスプレスダウン: {
    steps: [
      'Attach a bar or rope to a high pulley and grip it at shoulder width.',
      'Keeping your elbows fixed at your sides, push down until your elbows are fully extended.',
      'Return slowly until your forearms are slightly above parallel to the floor.',
    ],
    tips: ["Don't let your elbows move forward or back.", "Don't lean over the bar and push with your body weight."],
  },
  トライセプスエクステンション: {
    steps: [
      'Hold one dumbbell with both hands overhead.',
      'Without moving your elbows, lower the dumbbell behind your head.',
      'Extend your elbows to return it overhead.',
    ],
    tips: ["Don't let your elbows flare out.", "Don't arch your lower back."],
  },
  スカルクラッシャー: {
    steps: [
      'Lie on your back on a bench and hold an EZ bar directly over your shoulders.',
      'Without moving your upper arms, bend your elbows to lower the bar to just above your forehead.',
      'Extend your elbows to return to the start.',
    ],
    tips: ["Don't flare your elbows.", 'The bar passes over your face, so use a weight you can fully control.'],
  },
  トライセプスキックバック: {
    steps: [
      'Place one hand and one knee on a bench with your torso parallel to the floor.',
      'Keep your upper arm at your side and parallel to the floor, then extend your elbow to raise the dumbbell back.',
      'Bend your elbow to return.',
    ],
    tips: ["Don't move your upper arm.", 'Use a light weight and fully extend your elbow.'],
  },
  ナローベンチプレス: {
    steps: [
      'Lie on your back on a bench and grip the bar at shoulder width.',
      'Keep your elbows tucked and lower the bar to your lower chest.',
      'Extend your elbows to press up.',
    ],
    tips: [
      'Gripping too narrow can hurt your wrists. Shoulder width is enough.',
      "Don't flare your elbows.",
    ],
  },
  ナロープッシュアップ: {
    steps: [
      'Place your hands close together on the floor under your chest and form a straight line with your body.',
      'Keep your elbows tucked and bring your chest toward your hands.',
      'Push back up.',
    ],
    tips: ['Keep your elbows close to your body.'],
  },
  リバースプッシュアップ: {
    steps: [
      'With your back to a bench, place both hands on its edge and extend your legs in front of you.',
      'Bend your elbows back and lower your hips toward the floor.',
      'Once your upper arms are parallel to the floor, push back up.',
    ],
    tips: ['Going too low can hurt the front of your shoulders.', 'Bending your knees makes it easier.'],
  },
  ディップスマシン: {
    steps: [
      'Sit on the seat, secure yourself with the belt or pad, and grip the handles.',
      'Keep your elbows tucked and push down until your elbows are straight.',
      'Return slowly.',
    ],
    tips: ["Don't shrug."],
  },

  // --- 脚 ---
  スクワット: {
    steps: [
      'Rest the bar on your shoulders, set your feet shoulder-width apart, and point your toes slightly out.',
      'Lift your chest and squat down, pushing your hips back as you bend your knees.',
      'Lower until your thighs are parallel to the floor.',
      'Stand up by pushing the floor away through your whole foot.',
    ],
    tips: [
      "Don't let your knees cave in. Bend them in the same direction as your toes.",
      "Don't round your back. Always use the safety bars.",
    ],
  },
  フロントスクワット: {
    steps: [
      'Rest the bar across your collarbones and the front of your shoulders, holding it with your elbows high.',
      'Keeping your torso upright, squat straight down.',
      'Once your thighs are parallel to the floor, stand up.',
    ],
    tips: [
      'If your elbows drop, the bar rolls forward.',
      'If your wrists are stiff, hold the bar with your arms crossed.',
    ],
  },
  スミスマシンスクワット: {
    steps: [
      'Rest the bar on your shoulders and place your feet slightly in front of the bar.',
      'Unhook the bar and squat down, pushing your hips back.',
      'Once your thighs are parallel to the floor, stand up.',
    ],
    tips: ['Foot position changes where you feel it. The farther forward, the more it hits the glutes.'],
  },
  ハックスクワット: {
    steps: [
      'Put your back against the pad and your shoulders under the shoulder pads. Place your feet shoulder-width apart in the middle of the platform.',
      'Release the lock and bend your knees to squat deep.',
      'Push through your whole foot to return.',
    ],
    tips: ["Don't lock out your knees.", "Place your feet where your heels won't lift."],
  },
  ゴブレットスクワット: {
    steps: [
      'Hold a dumbbell or kettlebell against your chest.',
      'Keeping your torso upright, squat until your elbows are inside your knees.',
      'Stand up.',
    ],
    tips: ['Great for practicing squat form.', 'Keep the weight close to your body.'],
  },
  自重スクワット: {
    steps: [
      'Stand with your feet shoulder-width apart, arms extended in front of you or hands clasped behind your head.',
      'Push your hips back and squat until your thighs are parallel to the floor.',
      'Stand up.',
    ],
    tips: ["Don't let your knees cave in.", "Don't let your heels lift."],
  },
  ワイドスクワット: {
    steps: [
      'Take a stance 1.5–2 times shoulder width with your toes pointed out.',
      'Squat straight down, pushing your knees out over your toes.',
      'Stand up.',
    ],
    tips: ['Tends to hit the inner thighs and glutes.', "Don't let your knees cave in."],
  },
  ブルガリアンスクワット: {
    steps: [
      'Stand in front of a bench and rest the top of your rear foot on it.',
      'Put your weight on your front foot and squat down, leaning your torso slightly forward.',
      'Once your front thigh is parallel to the floor, push through your front foot to stand up.',
    ],
    tips: [
      'If your front foot is too close, your knee travels too far forward.',
      "If you're wobbly, start without weights.",
    ],
  },
  ランジ: {
    steps: [
      'Stand tall holding the dumbbells.',
      'Take a big step forward with one leg and lower your hips until both knees are at 90 degrees.',
      'Push off with your front foot to return to the start.',
    ],
    tips: ['Keep your torso upright.', "Don't let your front knee cave in."],
  },
  ピストルスクワット: {
    steps: [
      'Stand on one leg with the other leg extended in front of you.',
      'Keeping your balance, squat until your hips approach your heel.',
      'Stand back up on one leg.',
    ],
    tips: ["If it's too hard, hold on to a post or similar support.", "Don't let your heel lift."],
  },
  ジャンプスクワット: {
    steps: [
      'Stand with your feet shoulder-width apart and squat down.',
      'Swing your arms and jump straight up as high as you can.',
      'Land softly on the balls of your feet and flow straight into the next squat.',
    ],
    tips: ["Don't land with straight knees."],
  },
  ステップアップ: {
    steps: [
      'Stand in front of a box about knee height.',
      'Place one foot on the box and push through that foot to stand on top.',
      'Keeping the same foot on the box, step down slowly.',
    ],
    tips: ["Don't push off with the foot on the floor.", "Make sure the box doesn't wobble."],
  },
  レッグプレス: {
    steps: [
      'Sit on the seat and place your feet shoulder-width apart in the middle of the platform.',
      'Release the lock and bend your knees toward your chest.',
      'Push through your whole foot and stop just short of locking out your knees.',
    ],
    tips: ["Don't lock out your knees.", "Don't go so deep that your hips lift off the seat."],
  },
  レッグエクステンション: {
    steps: [
      "Sit with your knee joints aligned with the machine's pivot and the pad resting on your lower shins.",
      'Extend your knees to lift the pad.',
      'Pause for one second at the top, then lower slowly.',
    ],
    tips: ["Don't lift your hips.", "Don't kick the weight up with momentum."],
  },
  レッグカール: {
    steps: [
      'Lie face down (or sit) with the pad behind your ankles.',
      'Bend your knees to bring the pad toward your glutes.',
      'Return slowly.',
    ],
    tips: ["Don't arch your lower back.", 'Pointing your toes reduces calf involvement.'],
  },
  ルーマニアンデッドリフト: {
    steps: [
      'Stand holding the bar in front of your thighs with a slight bend in your knees.',
      'Keeping your back straight, push your hips back and lower the bar along your legs.',
      'Once your hamstrings are fully stretched (around mid-shin), drive your hips forward to stand up.',
    ],
    tips: ["Don't change your knee angle partway through.", 'Stop just before your back starts to round.'],
  },
  ノルディックハムストリングカール: {
    steps: [
      'Kneel with your ankles anchored (have a partner hold them down).',
      'Keeping your body in a straight line from knees to head, lower yourself forward slowly.',
      "When you can't hold it any longer, catch yourself with your hands and push back up.",
    ],
    tips: ['Very demanding. Start with just the lowering phase.', "Don't bend at the hips."],
  },
  ヒップスラスト: {
    steps: [
      'Rest your upper back, just below the shoulder blades, against a bench and place the bar across your hip crease.',
      'Set your feet hip-width apart and drive through your heels to lift your hips.',
      'When your shoulders to knees form a straight line, squeeze your glutes, then lower slowly.',
    ],
    tips: ["Don't arch your lower back. Keep your chin tucked.", 'Wrapping a pad around the bar takes away the pain.'],
  },
  グルートブリッジ: {
    steps: [
      'Lie on your back with your knees bent and your feet hip-width apart.',
      'Drive through your heels to lift your hips.',
      'When your shoulders to knees form a straight line, squeeze your glutes, then lower slowly.',
    ],
    tips: ['Lift with your glutes, not your lower back.'],
  },
  グルートキックバック: {
    steps: [
      'Get on all fours (or stand with a cable attached to your ankle).',
      'Kick one leg back and up, squeezing your glutes.',
      'Return slowly.',
    ],
    tips: ["Don't arch your lower back.", "Don't let your pelvis rotate open to the side."],
  },
  ヒップアブダクション: {
    steps: [
      'Sit in the machine with the pads against the outside of your knees.',
      'Push your legs apart.',
      'Return slowly.',
    ],
    tips: ['Leaning your torso slightly forward makes it hit the glutes more.'],
  },
  ヒップアダクション: {
    steps: [
      'Sit in the machine with the pads against the inside of your knees.',
      'Squeeze your legs together.',
      'Open slowly until you feel your inner thighs stretch.',
    ],
    tips: ["Don't start with too wide a range."],
  },
  カーフレイズ: {
    steps: [
      'Stand with the balls of your feet on a step and your heels hanging off the edge.',
      'Raise your heels as high as you can.',
      'Pause for one second at the top, then lower slowly until your heels are below the step.',
    ],
    tips: ["Don't bounce. Pause fully at the top and bottom.", 'Keep your knees straight.'],
  },
  ケトルベルスイング: {
    steps: [
      'Hold the kettlebell with your feet slightly wider than shoulder width.',
      'Push your hips back and swing the kettlebell back between your legs.',
      'Snap your hips forward and use that momentum to swing it up to chest height.',
    ],
    tips: ["Don't lift with your arms. Power the swing with your hips.", "Don't round your back."],
  },
  パワークリーン: {
    steps: [
      'Set up in the same position as a deadlift, gripping the bar slightly wider than shoulder width.',
      'Once the bar passes your knees, explosively extend your whole body and pull it up as if jumping.',
      'Drop quickly under the bar, whip your elbows forward, and catch it on your shoulders.',
    ],
    tips: [
      "Don't pull with your arms. Drive the bar up with the extension of your legs and hips.",
      'It takes technique, so practice with a light bar before adding weight.',
    ],
  },
  スナッチ: {
    steps: [
      'Grip the bar with a wide grip and set up with a straight back.',
      'Explosively extend your whole body to pull the bar up.',
      'Drop under the bar, catch it overhead with locked elbows, and stand up.',
    ],
    tips: ['It takes technique. Get coaching or practice thoroughly with a light bar.'],
  },
  スラスター: {
    steps: [
      'Stand with the weight held at the front of your shoulders.',
      'Squat deep.',
      'Use the momentum of standing up to press the weight overhead.',
    ],
    tips: ['Link the squat and the press in one continuous motion.'],
  },
  バーピー: {
    steps: [
      'From standing, squat down and place both hands on the floor.',
      'Jump both feet back into a push-up position.',
      'Jump your feet back toward your hands, stand up, and jump straight up.',
    ],
    tips: ["Don't let your hips sag in the push-up position."],
  },
  ファーマーズウォーク: {
    steps: [
      'Stand holding a heavy dumbbell in each hand.',
      'With your chest up and shoulders down, walk with short steps.',
      'Once you reach your set distance or time, lower the weights slowly to the floor.',
    ],
    tips: ["Don't let your body sway from side to side."],
  },

  // --- 腹 ---
  クランチ: {
    steps: [
      'Lie on your back with your knees bent and your hands behind your head or across your chest.',
      'Curl your back as if looking at your navel, until your shoulder blades leave the floor.',
      'Return slowly.',
    ],
    tips: ["Don't pull on your neck with your hands.", 'Keep your lower back on the floor.'],
  },
  シットアップ: {
    steps: [
      'Lie on your back with your knees bent and your feet anchored.',
      'Curl your back and raise your torso up to your knees.',
      'Lower slowly.',
    ],
    tips: ["Don't use momentum to sit up.", 'If your lower back hurts, switch to crunches.'],
  },
  ケーブルクランチ: {
    steps: [
      'Attach a rope to a high pulley, kneel, and hold the rope beside your head.',
      'Without moving your hips, curl your back to bring your elbows toward your knees.',
      'Return slowly.',
    ],
    tips: ["Don't sit your hips back and pull with your body weight.", "Don't pull with your arms."],
  },
  レッグレイズ: {
    steps: [
      'Hang from a bar (or lie on your back with your hands at your sides).',
      'Keeping your legs together, raise them until they are parallel to the floor.',
      'Lower slowly.',
    ],
    tips: ["Don't swing your body.", "If it's too hard, bend your knees."],
  },
  アブローラー: {
    steps: [
      'Kneel, grip the roller, and place it directly under your shoulders.',
      'Keeping your abs braced, roll the wheel forward to extend your body.',
      'Stop just before your lower back arches, and pull back using your abs.',
    ],
    tips: [
      "Don't arch your lower back. Going just short of that point is enough.",
      'At first, face a wall to limit how far you can roll.',
    ],
  },
  プランク: {
    steps: [
      'Lie face down, place your elbows directly under your shoulders, and lift your body.',
      'Form a straight line from head to heels.',
      'Keep your abs and glutes braced and hold for your set time.',
    ],
    tips: ["Don't let your hips sag or pike up.", "Don't hold your breath."],
  },
  サイドプランク: {
    steps: [
      'Lie on your side with your elbow directly under your shoulder.',
      'Lift your hips so your body forms a straight line from head to feet.',
      'Hold for your set time, then do the other side.',
    ],
    tips: ["Don't let your hips sag.", "Don't let your body tip forward or back."],
  },
  ロシアンツイスト: {
    steps: [
      'Sit with your knees bent and lean your torso slightly back.',
      'Clasp your hands in front of your chest (or hold a weight) and twist your torso side to side.',
      'Keep alternating sides.',
    ],
    tips: ["Don't just swing your arms. Rotate your whole chest.", "Don't round your back too much."],
  },
  サイドベント: {
    steps: [
      'Stand tall holding a dumbbell in one hand.',
      'Bend your torso straight to the side holding the dumbbell.',
      'Pull back up using the obliques on the opposite side.',
    ],
    tips: [
      "Don't lean forward or back.",
      'Holding weights in both hands cancels out the load, so use one hand.',
    ],
  },
  バイシクルクランチ: {
    steps: [
      'Lie on your back with your hands behind your head and both feet off the floor.',
      'Pull one knee toward your chest while bringing the opposite elbow toward it.',
      'Alternate sides as if pedaling a bicycle.',
    ],
    tips: ["Don't pull on your neck.", 'Go slowly and twist all the way.'],
  },
  Vシットアップ: {
    steps: [
      'Lie on your back with your arms extended overhead.',
      'Lift your legs and torso at the same time so your body forms a V, and touch your toes with your hands.',
      'Return slowly.',
    ],
    tips: ["Don't use momentum.", "If it's too hard, bend your knees."],
  },
  ドラゴンフラッグ: {
    steps: [
      'Lie on your back on a bench and grab its edge beside your head.',
      'Pivoting on your shoulders, lift your body while keeping it in a straight line.',
      'Keeping your body straight, lower slowly.',
    ],
    tips: ['Very demanding. If your lower back arches, do it with your knees bent.'],
  },
  マウンテンクライマー: {
    steps: [
      'Get into a push-up position.',
      'Pull one knee toward your chest.',
      'Switch legs quickly with a light hop.',
    ],
    tips: ["Don't raise your hips too high.", "Don't let your shoulders shift behind your hands."],
  },
  ウッドチョップ: {
    steps: [
      'Attach a handle to a high pulley, stand side-on to the machine, and grip it with both hands.',
      'Keeping your arms straight, rotate your torso diagonally down toward the opposite knee.',
      'Return slowly. Do the other side too.',
    ],
    tips: ['Pull by rotating your torso, not with your arms.'],
  },

  // --- バリエーション ---
  トラップバーデッドリフト: {
    difference:
      'Stand inside a hexagonal bar (trap bar) and grip the handles at your sides. With the bar beside your body, it is easier to keep your torso upright, and your knees bend more deeply.',
  },
  アシスト懸垂: {
    difference:
      "Use an assisted machine's knee pad or a resistance band to support part of your body weight. The movement is the same as a pull-up.",
  },
  ナローグリッププルダウン: {
    difference: 'Pull with a narrow-grip bar or a V-handle that puts your palms facing each other.',
  },
  ペンドレイロウ: {
    difference:
      'Hinge your torso until it is nearly parallel to the floor, return the bar to the floor every rep, and pull it to your lower chest (around the bottom of your sternum).',
  },
  ケーブルサイドレイズ: {
    difference: 'Hold the handle of a low pulley in the hand farther from the pulley and raise one arm at a time.',
  },
  マシンサイドレイズ: {
    difference:
      "Raise your arms with the outside of your arms against the machine's pads. Adjust the seat so your shoulders line up with the machine's pivot.",
  },
  インクラインサイドレイズ: {
    difference:
      'Tilt your body at an angle, for example by leaning sideways against an inclined bench, and raise one arm at a time. The side delts get a greater stretch at the bottom.',
  },
  ローププレスダウン: {
    difference: 'Grip a rope instead of a bar. At the bottom, finish by spreading your hands outward.',
  },
  ローバースクワット: {
    difference:
      'Carry the bar on top of your shoulder blades (around the rear delts) instead of at the base of your neck. Your torso leans further forward and your hips do more of the work.',
  },
  ボックススクワット: {
    difference:
      'Briefly sit lightly on a box or bench placed behind you, then stand up. Your squat depth is the same every rep.',
  },
  ポーズスクワット: {
    difference: 'Pause for 1–3 seconds at the very bottom before standing up. You cannot use the rebound.',
  },
  スプリットスクワット: {
    difference:
      'Keep your rear foot on the floor instead of on a bench, and move up and down without changing your split stance.',
  },
  バックランジ: {
    difference: 'Step backward instead of forward, lower your hips, and push through your front foot to return.',
  },
  ウォーキングランジ: {
    difference: 'Instead of returning to the start, keep moving forward by stepping out with alternating legs.',
  },
  サイドランジ: {
    difference:
      'Take a big step to the side, bending the knee of the stepping leg and pushing your hips back. Keep the other leg straight.',
  },
  片足レッグプレス: {
    difference: "Press the platform one leg at a time. Use a weight that doesn't make your hips lift or your pelvis tilt.",
  },
  ライイングレッグカール: {
    difference: 'Done lying face down (the face-down version in the steps).',
  },
  スタンディングレッグカール: {
    difference: 'While standing, place the pad behind one ankle at a time and bend your knee.',
  },
  シーテッドカーフレイズ: {
    difference:
      'Sit with your knees bent to about 90 degrees and lift the pad (or weight) on your knees by raising your heels. It uses the soleus more than straight-knee calf raises.',
  },
  ハンギングレッグレイズ: {
    difference:
      'Done hanging from a bar (or supporting yourself on an elbow-rest station). You may also bend your knees and pull them up instead of straight legs.',
  },
}
