# Mosaigotchi

A clingy virtual pet that lives on a small pixel gadget, and the web page that simulates it. These are the words for the pet, what it does and what shows on its screen.

## Language

### The pet and its owner

**Owner**:
The person who has the **Pet**: names it, feeds it, puts up with it. The person who runs this project is the maintainer.
_Avoid_: User, player

**Pet**:
The character that lives on the **Device**, with one name, one **Look**, one **Voice** and three **Needs**.
_Avoid_: Partner (only the tagline says "pocket partner"), character, avatar

**Look**:
Everything that decides how a **Pet** appears, one choice per field: its species, skin, hair, headwear, build, outfit and the rest.
_Avoid_: Skin, style, appearance

**Part**:
One drawn piece of a **Look**, such as a hair style, a hat or an outfit.
_Avoid_: Asset, layer

**Slot**:
One of the seven materials a **Look** recolours: skin, hair, top, legs, accent, gear and tone. The last is the picked skin tone, which a cat shows on its muzzle and a plant on its pot; it has nothing to do with the **Tone** of a **Voice**.

**Voice**:
How a **Pet** sounds when it speaks: one **Tone** and four dials (pitch, size, delivery and pace).
_Avoid_: Speaker

**Tone**:
The timbre a **Voice** is built on, one of ten.
_Avoid_: Timbre, model voice

**Babble**:
One short beep per letter, which stands in for the **Voice** while it loads and where it cannot run.

**Starter pet**:
One of the ten ready-made **Pets** the **Creator** offers, to take as it is or to start from. Together they are the cast.
_Avoid_: Example pet, preset, template

**Need**:
One of the three things an **Owner** looks after: fullness, affection and ego. The battery is not a need.
_Avoid_: Stat

**Take**:
A line the **Owner** writes for the **Pet** to announce as its own opinion.

**Visitor**:
The second **Pet** that comes by for a talk. It is dressed as one of the **Starter pets**.
_Avoid_: Guest, friend

### What the pet does

**State**:
What the **Pet** is in at any one moment; it is always in exactly one. Every state has one **Script**.
_Avoid_: Mode, status

**Scene**:
What the screen shows while the **Pet** is in one **State**.

**Script**:
The course of one **State**: its **Beats**, how long it lasts and what comes next.

**Beat**:
One timed step of a **Script**, changing what shows or sounds from that moment on.

**Variant**:
One of several sets of lines a **Script** plays, one each time it runs. They are dealt like cards, a round at a time, so none plays twice in a row and none is left out for long.

**Special**:
A set of lines a **Script** plays in place of a **Variant** on one certain run (the second rock), or once after a **Slight**.

**Slight**:
Something the **Owner** did that the **Pet** has not got over: a joke not laughed at, a washed mug not praised. It brings it up once, later.

**Activity**:
One thing the **Pet** and its **Owner** can do, over one or more **States**, with rules or a picture of its own. The soup is one.
_Avoid_: Minigame, feature

**Gag**:
Something the **Pet** starts on its own while it is idle. An **Activity** can also be a gag.

**Deed**:
What an **Owner** does to the **Device**: tap, swipe, rub, blow or shake. The first three are touches.
_Avoid_: Gesture, action, input

### On the screen

**Caption**:
The text at the top of the screen, on a band the **Pet** never reaches into. In a **Close-up** it stands on a strip under the face instead.
_Avoid_: Title, headline

**Sub**:
The one line at the bottom of the screen, on a band that covers the **Pet**'s feet while it shows.
_Avoid_: Subtitle, footer

**Card**:
Big words that fill the screen instead of the **Pet**, appearing a line at a time.

**Reaction card**:
A **Card** of one word that stands for a moment between an **Owner**'s answer and the **Scene** it causes.

**Meter**:
The bar on the idle screen that shows a **Need** or the battery. A need is what the pet has; a meter is how it is shown.
_Avoid_: Gauge

**Prop**:
A thing in a **Scene** that is not the **Pet**, such as a mug, a laptop or a suitcase.

**Extra**:
One small thing beside the **Pet**'s head, such as a thought bubble or a cloud.

**Visual effect**:
Small moving bits around the **Pet**: hearts, rain, confetti, steam.
_Avoid_: Effect alone, which can also mean a request to the hardware

**Hardware effect**:
Something the **Pet** asks the **Device** to do: speak, play a sound or a tune, buzz, save.
_Avoid_: Effect alone

**Sticker edge**:
The soft tinted outline around the whole **Pet** that makes it read on a black screen.
_Avoid_: Outline, glow

**Bust**:
The **Pet** from the chest up, shown above the buttons of a question.

**Close-up**:
The **Pet**'s face filling the screen.
_Avoid_: Zoom, portrait

**Dead screen**:
The **Device** with an empty battery and no cable: it shows next to nothing and takes no **Deed**.

### Around the pet

**Device**:
The square gadget the **Pet** lives on, real or simulated.

**Simulator**:
The web page that stands in for the **Device**.

**Creator**:
The panel where an **Owner** names a **Pet** and builds its **Look** and **Voice**.
_Avoid_: Editor, customiser

**Lab**:
The panel that starts any **Scene** on demand and overrides **Needs**, battery and time.
_Avoid_: Debug panel, settings

**Hands strip**:
The row of buttons under the **Device** that stand in for an **Owner**'s hands.
_Avoid_: Toolbar, controls

**Resting**:
Said of a control on the page that would do nothing right now and shows it, without being switched off.
_Avoid_: Disabled

**Sheet**:
A picture of many frames side by side, made to judge the art by eye.

**Reel**:
The short video that started the genre and that Mosaigotchi is a spiritual successor of. It is the reference for what such a pet does and how fast.
