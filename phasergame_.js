"use strict";
(self.webpackChunk_N_E = self.webpackChunk_N_E || []).push([[1807], {
    41807: function(e, i, t) {
        t.r(i),
        t.d(i, {
            default: function() {
                return Y
            }
        });
        var s = t(52676)
          , r = t(75271)
          , a = t(25506)
          , n = t.n(a)
          , h = t(84965);
        let m = {
            1: {
                width: 196,
                height: 164
            },
            2: {
                width: 228,
                height: 180
            },
            3: {
                width: 258,
                height: 195
            },
            4: {
                width: 288,
                height: 210
            },
            5: {
                width: 348,
                height: 240
            },
            6: {
                width: 318,
                height: 225
            },
            7: {
                width: 348,
                height: 240
            }
        }
          , l = {
            1: {
                x: 40,
                y: 82
            },
            2: {
                x: 40,
                y: 82
            },
            3: {
                x: 68,
                y: 82
            },
            4: {
                x: 100,
                y: 82
            },
            5: {
                x: 114,
                y: 96
            },
            6: {
                x: 100,
                y: 80
            },
            7: {
                x: 100,
                y: 82
            }
        }
          , o = {
            1: {
                x: 161,
                y: 59
            },
            2: {
                x: 193,
                y: 75
            },
            3: {
                x: 224,
                y: 75
            },
            4: {
                x: 254,
                y: 75
            },
            5: {
                x: 310,
                y: 98
            },
            6: {
                x: 284,
                y: 89
            },
            7: {
                x: 314,
                y: 104
            }
        }
          , p = {
            1: {
                x: 158,
                y: 66
            },
            2: {
                x: 190,
                y: 82
            },
            3: {
                x: 220,
                y: 84
            },
            4: {
                x: 250,
                y: 82
            },
            5: {
                x: 308,
                y: 105
            },
            6: {
                x: 284,
                y: 89
            },
            7: {
                x: 314,
                y: 104
            }
        }
          , g = {
            6: {
                x: 136,
                y: 43
            }
        }
          , c = {
            1: {
                zoomXMultiplier: .825,
                zoomYMultiplier: .85,
                xOffsetMultiplier: .0925,
                yOffsetMultiplier: .09
            },
            2: {
                zoomXMultiplier: .85,
                zoomYMultiplier: .85,
                xOffsetMultiplier: .075,
                yOffsetMultiplier: .125
            },
            3: {
                zoomXMultiplier: .875,
                zoomYMultiplier: .85,
                xOffsetMultiplier: .06,
                yOffsetMultiplier: .125
            },
            4: {
                zoomXMultiplier: .9,
                zoomYMultiplier: .85,
                xOffsetMultiplier: .045,
                yOffsetMultiplier: .135
            },
            5: {
                zoomXMultiplier: .9,
                zoomYMultiplier: .85,
                xOffsetMultiplier: .0575,
                yOffsetMultiplier: .145
            },
            6: {
                zoomXMultiplier: .9,
                zoomYMultiplier: .85,
                xOffsetMultiplier: .0575,
                yOffsetMultiplier: .175
            },
            7: {
                zoomXMultiplier: .9,
                zoomYMultiplier: .85,
                xOffsetMultiplier: .06,
                yOffsetMultiplier: .2
            }
        };
        var d = t(93417)
          , _ = t(50794);
        class f {
            handleJukeboxClickPrivate() {
                d.a.getState().setModalState({
                    type: "mp3_player"
                })
            }
            drawJukebox() {
                let {x: e, y: i} = o[this.facilityId] || o[1];
                this.jukeboxSprite = this.scene.add.sprite(1 * e, 1 * i, "jukebox_spritesheet"),
                this.jukeboxSprite.setOrigin(0, 0)
            }
            drawGenerator() {
                var e;
                let {x: i, y: t} = 6 !== (e = this.facilityId) ? g[6] : g[e]
                  , s = this.scene.add.sprite(1 * i, 1 * t, "generator_spritesheet");
                s.setOrigin(0, 0),
                setTimeout( () => {
                    s.play("generator_animation")
                }
                , 1e3)
            }
            drawJukeboxHitbox() {
                let {x: e, y: i} = p[this.facilityId] || p[1]
                  , t = this.scene.add.rectangle(1 * e, 1 * i, 36, 54);
                t.setOrigin(0, 0),
                t.setInteractive(),
                t.on("pointerover", () => {
                    this.scene.input.setDefaultCursor("pointer")
                }
                ),
                t.on("pointerout", () => {
                    this.scene.input.setDefaultCursor("default")
                }
                ),
                t.on("pointerdown", this.handleJukeboxClickPrivate)
            }
            create() {
                let e = this.scene.add.image(0, 0, "facility_".concat(this.facilityId));
                e.setOrigin(0, 0),
                e.setDisplaySize(this.sizeConfig.roomWidth, this.sizeConfig.roomHeight),
                this.drawJukebox(),
                6 === this.facilityId && this.drawGenerator(),
                this.drawJukeboxHitbox()
            }
            constructor(e, i, t) {
                this.jukeboxSprite = null,
                this.scene = e,
                this.facilityId = i,
                this.sizeConfig = t,
                _.J.subscribe(e => {
                    var i, t, s;
                    e.music.isPlaying ? null === (i = this.jukeboxSprite) || void 0 === i || i.play("jukebox_animation") : (null === (t = this.jukeboxSprite) || void 0 === t || t.stop(),
                    null === (s = this.jukeboxSprite) || void 0 === s || s.setFrame(0))
                }
                )
            }
        }
        class u {
            createTile(e, i) {
                let {tileWidth: t, tileHeight: s, resizeFactor: r} = this.sizeConfig
                  , {y: a, x: h} = l[this.facilityIndex] || {
                    x: 0,
                    y: 0
                }
                  , m = this.scene.add.image(0, 0, "square")
                  , o = this.scene.add.container(t / 2 * (i - e) + h * r, s / 2 * (i + e) + a * r, [m]);
                o.tileSquare = m,
                m.setTint(16250871),
                m.setOrigin(0, 0),
                m.setDisplaySize(t, s);
                let p = new (n()).Geom.Polygon([{
                    x: 28,
                    y: 0
                }, {
                    x: 32,
                    y: 0
                }, {
                    x: 60,
                    y: 14
                }, {
                    x: 60,
                    y: 16
                }, {
                    x: 32,
                    y: 30
                }, {
                    x: 28,
                    y: 30
                }, {
                    x: 0,
                    y: 16
                }, {
                    x: 0,
                    y: 14
                }]);
                m.setInteractive(p, n().Geom.Polygon.Contains),
                o.tileX = e,
                o.tileY = i,
                this.setupInteraction(o, m, e, i);
                let g = "".concat(e, ",").concat(i);
                return this.tileContainers.set(g, o),
                o
            }
            setupInteraction(e, i, t, s) {
                i.on("pointerover", () => {
                    i.setTint(16777215),
                    e.setAlpha(.825)
                }
                ),
                i.on("pointerout", () => {
                    i.setTint(16250871),
                    e.setAlpha(1)
                }
                ),
                i.on("pointerdown", () => {
                    this.onTileSelected(e)
                }
                )
            }
            getMinerConfig(e) {
                let i = {
                    1: {
                        x: 6,
                        y: -14,
                        width: 44,
                        height: 39
                    },
                    2: {
                        x: 6,
                        y: -14,
                        width: 44,
                        height: 39
                    },
                    3: {
                        x: 8,
                        y: -26,
                        width: 44,
                        height: 54
                    },
                    4: {
                        x: 8,
                        y: -18,
                        width: 44,
                        height: 45
                    },
                    5: {
                        x: 8,
                        y: -20,
                        width: 44,
                        height: 45
                    },
                    6: {
                        x: 8,
                        y: -28,
                        width: 44,
                        height: 55
                    },
                    7: {
                        x: 8,
                        y: -48,
                        width: 45,
                        height: 73
                    },
                    8: {
                        x: 6,
                        y: -14,
                        width: 44,
                        height: 39
                    },
                    9: {
                        x: 8,
                        y: -26,
                        width: 44,
                        height: 54
                    },
                    10: {
                        x: 8,
                        y: -18,
                        width: 44,
                        height: 45
                    },
                    11: {
                        x: 18,
                        y: -16,
                        width: 22,
                        height: 34
                    },
                    12: {
                        x: 10,
                        y: -20,
                        width: 40,
                        height: 42
                    },
                    13: {
                        x: 12,
                        y: -14,
                        width: 36,
                        height: 35
                    },
                    14: {
                        x: 16,
                        y: -18,
                        width: 26,
                        height: 39
                    },
                    15: {
                        x: 6,
                        y: -15,
                        width: 44,
                        height: 44
                    },
                    16: {
                        x: 10,
                        y: -28,
                        width: 44,
                        height: 54
                    },
                    17: {
                        x: 9,
                        y: -28,
                        width: 39,
                        height: 51
                    },
                    18: {
                        x: 8,
                        y: -23,
                        width: 44,
                        height: 49
                    },
                    19: {
                        x: 8,
                        y: -47,
                        width: 44,
                        height: 75
                    },
                    20: {
                        x: 10,
                        y: -28,
                        width: 44,
                        height: 54
                    },
                    21: {
                        x: 9,
                        y: -28,
                        width: 39,
                        height: 51
                    },
                    22: {
                        x: 8,
                        y: -23,
                        width: 44,
                        height: 49
                    },
                    23: {
                        x: 8,
                        y: -47,
                        width: 45,
                        height: 75
                    },
                    24: {
                        x: 16,
                        y: -18,
                        width: 24,
                        height: 38
                    },
                    25: {
                        x: 16,
                        y: -26,
                        width: 29,
                        height: 49
                    },
                    26: {
                        x: 11,
                        y: -29,
                        width: 39,
                        height: 54
                    },
                    27: {
                        x: 2,
                        y: -32,
                        width: 50,
                        height: 53
                    },
                    28: {
                        x: 2,
                        y: -30,
                        width: 60,
                        height: 60
                    },
                    29: {
                        x: 1,
                        y: -30,
                        width: 60,
                        height: 60
                    }
                };
                return i[e] || i.default
            }
            playAnimation(e, i) {
                if (e)
                    try {
                        e.play({
                            key: "miner_".concat(i, "_anim"),
                            randomFrame: !0
                        })
                    } catch (e) {}
            }
            addMinerToTile(e, i, t) {
                let s = "".concat(e, ",").concat(i)
                  , r = this.tileContainers.get(s);
                if (!r)
                    return;
                let {resizeFactor: a} = this.sizeConfig
                  , n = this.getMinerConfig(t)
                  , h = this.scene.add.sprite(n.x * a, n.y * a, "miner_".concat(t, "_spritesheet"));
                h.setOrigin(0, 0),
                h.setDisplaySize(n.width * a, n.height * a),
                this.playAnimation(h, t),
                r.add(h)
            }
            removeMinerFromTile(e, i) {
                let t = "".concat(e, ",").concat(i)
                  , s = this.tileContainers.get(t);
                s && s.list.filter(e => {
                    var i, t;
                    return null === (t = e.texture) || void 0 === t ? void 0 : null === (i = t.key) || void 0 === i ? void 0 : i.includes("miner")
                }
                ).forEach(e => {
                    s.remove(e),
                    e instanceof n().GameObjects.Sprite && e.scene && e.anims.stop(),
                    e.destroy()
                }
                )
            }
            getTile(e, i) {
                return this.tileContainers.get("".concat(e, ",").concat(i))
            }
            getAllTiles() {
                return Array.from(this.tileContainers.values())
            }
            setTilesVisibility(e) {
                this.getAllTiles().forEach(i => {
                    i.tileSquare && i.tileSquare.setAlpha(e ? 1 : 0)
                }
                )
            }
            constructor(e, i, t, s) {
                this.scene = e,
                this.sizeConfig = i,
                this.tileContainers = new Map,
                this.onTileSelected = t,
                this.facilityIndex = s
            }
        }
        class y {
            apply(e) {
                this.clear(),
                this.graphics = this.scene.add.graphics();
                let i = e.x
                  , t = e.y
                  , {tileWidth: s, tileHeight: r, resizeFactor: a} = this.sizeConfig;
                this.tween = this.scene.tweens.add({
                    targets: {
                        alpha: .725
                    },
                    alpha: .3625,
                    duration: 800,
                    yoyo: !0,
                    repeat: -1,
                    ease: "Sine.easeInOut",
                    onUpdate: e => {
                        let n = e.getValue();
                        this.drawGlow(i, t, s, r, a, n)
                    }
                })
            }
            drawGlow(e, i, t, s, r, a) {
                this.graphics && (this.graphics.clear(),
                this.graphics.lineStyle(6, 16763968, .3 * a),
                this.graphics.beginPath(),
                this.graphics.moveTo(e + 30 * r, i - 5),
                this.graphics.lineTo(e + t + 5, i + s / 2),
                this.graphics.lineTo(e + 30 * r, i + s + 5),
                this.graphics.lineTo(e - 5, i + s / 2),
                this.graphics.closePath(),
                this.graphics.strokePath(),
                this.graphics.lineStyle(3, 16763968, .7 * a),
                this.graphics.beginPath(),
                this.graphics.moveTo(e + 30 * r, i - 2),
                this.graphics.lineTo(e + t + 2, i + s / 2),
                this.graphics.lineTo(e + 30 * r, i + s + 2),
                this.graphics.lineTo(e - 2, i + s / 2),
                this.graphics.closePath(),
                this.graphics.strokePath())
            }
            clear() {
                this.tween && (this.tween.stop(),
                this.tween = null),
                this.graphics && (this.graphics.clear(),
                this.graphics.destroy(),
                this.graphics = null)
            }
            constructor(e, i) {
                this.graphics = null,
                this.tween = null,
                this.scene = e,
                this.sizeConfig = i
            }
        }
        class x {
            create() {
                this.scene.anims.exists("background_anim") || this.scene.anims.create({
                    key: "background_anim",
                    frames: this.scene.anims.generateFrameNumbers("background_spritesheet", {
                        start: 0,
                        end: 23
                    }),
                    frameRate: 9,
                    repeat: -1
                });
                let e = 360 * this.resizeFactor
                  , i = 300 * this.resizeFactor;
                this.createBackgroundTile(-18, -30, e, i),
                this.createBackgroundTile(e + -18, -30, e, i),
                this.createBackgroundTile(e + -18, i + -30, e, i),
                this.createBackgroundTile(-18, i + -30, e, i)
            }
            createBackgroundTile(e, i, t, s) {
                let r = this.scene.add.sprite(e, i, "background_spritesheet").setDisplaySize(t, s).setOrigin(0, 0).play("background_anim");
                this.backgroundSprites.push(r)
            }
            constructor(e) {
                this.backgroundSprites = [],
                this.scene = e,
                this.resizeFactor = 1
            }
        }
        var b = t(59742);
        class w extends n().Scene {
            preload() {
                this.load.image("background", "/game/background.png"),
                this.load.image("miner_1", "/game/miners/miner_1.png"),
                this.load.image("miner_2", "/game/miners/miner_2.png"),
                this.load.image("miner_3", "/game/miners/miner_3.png"),
                this.load.image("miner_4", "/game/miners/miner_4.png"),
                this.load.image("miner_5", "/game/miners/miner_5.png"),
                this.load.image("miner_6", "/game/miners/miner_6.png"),
                this.load.image("miner_7", "/game/miners/miner_7.png"),
                this.load.image("miner_8", "/game/miners/miner_8.png"),
                this.load.image("miner_9", "/game/miners/miner_9.png"),
                this.load.image("miner_10", "/game/miners/miner_10.png"),
                this.load.image("miner_11", "/game/miners/miner_11.png"),
                this.load.image("miner_12", "/game/miners/miner_12.png"),
                this.load.image("miner_13", "/game/miners/miner_13.png"),
                this.load.image("miner_14", "/game/miners/miner_14.png"),
                this.load.image("miner_15", "/game/miners/miner_15.png"),
                this.load.image("miner_16", "/game/miners/miner_16.png"),
                this.load.image("miner_17", "/game/miners/miner_17.png"),
                this.load.image("miner_18", "/game/miners/miner_18.png"),
                this.load.image("miner_19", "/game/miners/miner_19.png"),
                this.load.image("facility_1", "/game/facilities/facility_1.png"),
                this.load.image("facility_2", "/game/facilities/facility_2.png"),
                this.load.image("facility_3", "/game/facilities/facility_3.png"),
                this.load.image("facility_4", "/game/facilities/facility_4.png"),
                this.load.image("facility_5", "/game/facilities/facility_5.png"),
                this.load.image("facility_6", "/game/facilities/facility_6.png"),
                this.load.image("facility_7", "/game/facilities/facility_7.png"),
                this.load.image("square", "/game/square.png"),
                this.load.spritesheet("miner_1_spritesheet", "/game/miners/miner_1_spritesheet.png", {
                    frameWidth: 43,
                    frameHeight: 44
                }),
                this.load.spritesheet("miner_2_spritesheet", "/game/miners/miner_2_spritesheet.png", {
                    frameWidth: 44,
                    frameHeight: 45
                }),
                this.load.spritesheet("miner_3_spritesheet", "/game/miners/miner_3_spritesheet.png", {
                    frameWidth: 44,
                    frameHeight: 54
                }),
                this.load.spritesheet("miner_4_spritesheet", "/game/miners/miner_4_spritesheet.png", {
                    frameWidth: 44,
                    frameHeight: 45
                }),
                this.load.spritesheet("miner_5_spritesheet", "/game/miners/miner_5_spritesheet.png", {
                    frameWidth: 44,
                    frameHeight: 54
                }),
                this.load.spritesheet("miner_6_spritesheet", "/game/miners/miner_6_spritesheet.png", {
                    frameWidth: 44,
                    frameHeight: 55
                }),
                this.load.spritesheet("miner_7_spritesheet", "/game/miners/miner_7_spritesheet.png", {
                    frameWidth: 45,
                    frameHeight: 73
                }),
                this.load.spritesheet("miner_8_spritesheet", "/game/miners/miner_8_spritesheet.png", {
                    frameWidth: 44,
                    frameHeight: 45
                }),
                this.load.spritesheet("miner_9_spritesheet", "/game/miners/miner_9_spritesheet.png", {
                    frameWidth: 44,
                    frameHeight: 54
                }),
                this.load.spritesheet("miner_10_spritesheet", "/game/miners/miner_10_spritesheet.png", {
                    frameWidth: 44,
                    frameHeight: 45
                }),
                this.load.spritesheet("miner_16_spritesheet", "/game/miners/miner_16_spritesheet.png", {
                    frameWidth: 44,
                    frameHeight: 54
                }),
                this.load.spritesheet("miner_17_spritesheet", "/game/miners/miner_17_spritesheet.png", {
                    frameWidth: 39,
                    frameHeight: 51
                }),
                this.load.spritesheet("miner_18_spritesheet", "/game/miners/miner_18_spritesheet.png", {
                    frameWidth: 44,
                    frameHeight: 49
                }),
                this.load.spritesheet("miner_19_spritesheet", "/game/miners/miner_19_spritesheet.png", {
                    frameWidth: 44,
                    frameHeight: 75
                }),
                this.load.spritesheet("miner_20_spritesheet", "/game/miners/miner_20_spritesheet.png", {
                    frameWidth: 44,
                    frameHeight: 54
                }),
                this.load.spritesheet("miner_21_spritesheet", "/game/miners/miner_21_spritesheet.png", {
                    frameWidth: 39,
                    frameHeight: 51
                }),
                this.load.spritesheet("miner_22_spritesheet", "/game/miners/miner_22_spritesheet.png", {
                    frameWidth: 44,
                    frameHeight: 49
                }),
                this.load.spritesheet("miner_23_spritesheet", "/game/miners/miner_23_spritesheet.png", {
                    frameWidth: 45,
                    frameHeight: 75
                }),
                this.load.spritesheet("miner_24_spritesheet", "/game/miners/miner_24_spritesheet.png", {
                    frameWidth: 32,
                    frameHeight: 50
                }),
                this.load.spritesheet("miner_25_spritesheet", "/game/miners/miner_25_spritesheet.png", {
                    frameWidth: 29,
                    frameHeight: 49
                }),
                this.load.spritesheet("miner_26_spritesheet", "/game/miners/miner_26_spritesheet.png", {
                    frameWidth: 44,
                    frameHeight: 60
                }),
                this.load.spritesheet("miner_27_spritesheet", "/game/miners/miner_27_spritesheet.png", {
                    frameWidth: 56,
                    frameHeight: 59
                }),
                this.load.spritesheet("miner_28_spritesheet", "/game/miners/miner_28_spritesheet.png", {
                    frameWidth: 80,
                    frameHeight: 80
                }),
                this.load.spritesheet("miner_29_spritesheet", "/game/miners/miner_29_spritesheet.png", {
                    frameWidth: 80,
                    frameHeight: 80
                }),
                this.load.spritesheet("miner_11_spritesheet", "/game/miners/miner_11_spritesheet.png", {
                    frameWidth: 22,
                    frameHeight: 34
                }),
                this.load.spritesheet("miner_12_spritesheet", "/game/miners/miner_12_spritesheet.png", {
                    frameWidth: 40,
                    frameHeight: 42
                }),
                this.load.spritesheet("miner_13_spritesheet", "/game/miners/miner_13_spritesheet.png", {
                    frameWidth: 41,
                    frameHeight: 40
                }),
                this.load.spritesheet("miner_14_spritesheet", "/game/miners/miner_14_spritesheet.png", {
                    frameWidth: 26,
                    frameHeight: 39
                }),
                this.load.spritesheet("miner_15_spritesheet", "/game/miners/miner_15_spritesheet.png", {
                    frameWidth: 32,
                    frameHeight: 32
                }),
                this.load.spritesheet("background_spritesheet", "/game/background_spritesheet.png", {
                    frameWidth: 360,
                    frameHeight: 300,
                    spacing: 4
                }),
                this.load.spritesheet("jukebox_spritesheet", "/game/jukebox_spritesheet.png", {
                    frameWidth: 28,
                    frameHeight: 56
                }),
                this.load.spritesheet("generator_spritesheet", "/game/generator_spritesheet.png", {
                    frameWidth: 66,
                    frameHeight: 56
                })
            }
            create() {
                this.background = new x(this),
                this.background.create(),
                this.room = new f(this,this.currentFacility,this.sizeConfig),
                this.tileManager = new u(this,this.sizeConfig,this.handleTileSelection.bind(this),this.currentFacility),
                this.glowEffect = new y(this,this.sizeConfig),
                this.room.create(),
                this.anims.create({
                    key: "miner_1_anim",
                    frames: this.anims.generateFrameNumbers("miner_1_spritesheet", {
                        start: 0,
                        end: 15
                    }),
                    frameRate: 11,
                    repeat: -1,
                    hideOnComplete: !1,
                    yoyo: !1
                }),
                this.anims.create({
                    key: "miner_2_anim",
                    frames: this.anims.generateFrameNumbers("miner_2_spritesheet", {
                        start: 0,
                        end: 15
                    }),
                    frameRate: 7,
                    repeat: -1,
                    hideOnComplete: !1,
                    yoyo: !1
                }),
                this.anims.create({
                    key: "miner_3_anim",
                    frames: this.anims.generateFrameNumbers("miner_3_spritesheet", {
                        start: 0,
                        end: 15
                    }),
                    frameRate: 8,
                    repeat: -1,
                    hideOnComplete: !1,
                    yoyo: !1
                }),
                this.anims.create({
                    key: "miner_4_anim",
                    frames: this.anims.generateFrameNumbers("miner_4_spritesheet", {
                        start: 0,
                        end: 15
                    }),
                    frameRate: 12,
                    repeat: -1,
                    hideOnComplete: !1,
                    yoyo: !1
                }),
                this.anims.create({
                    key: "miner_5_anim",
                    frames: this.anims.generateFrameNumbers("miner_5_spritesheet", {
                        start: 0,
                        end: 15
                    }),
                    frameRate: 8,
                    repeat: -1,
                    hideOnComplete: !1,
                    yoyo: !1
                }),
                this.anims.create({
                    key: "miner_6_anim",
                    frames: this.anims.generateFrameNumbers("miner_6_spritesheet", {
                        start: 0,
                        end: 15
                    }),
                    frameRate: 14,
                    repeat: -1,
                    hideOnComplete: !1,
                    yoyo: !1
                }),
                this.anims.create({
                    key: "miner_7_anim",
                    frames: this.anims.generateFrameNumbers("miner_7_spritesheet", {
                        start: 0,
                        end: 15
                    }),
                    frameRate: 15,
                    repeat: -1,
                    hideOnComplete: !1,
                    yoyo: !1
                }),
                this.anims.create({
                    key: "miner_8_anim",
                    frames: this.anims.generateFrameNumbers("miner_8_spritesheet", {
                        start: 0,
                        end: 15
                    }),
                    frameRate: 8,
                    repeat: -1,
                    hideOnComplete: !1,
                    yoyo: !1
                }),
                this.anims.create({
                    key: "miner_9_anim",
                    frames: this.anims.generateFrameNumbers("miner_9_spritesheet", {
                        start: 0,
                        end: 15
                    }),
                    frameRate: 8,
                    repeat: -1,
                    hideOnComplete: !1,
                    yoyo: !1
                }),
                this.anims.create({
                    key: "miner_10_anim",
                    frames: this.anims.generateFrameNumbers("miner_10_spritesheet", {
                        start: 0,
                        end: 15
                    }),
                    frameRate: 8,
                    repeat: -1,
                    hideOnComplete: !1,
                    yoyo: !1
                }),
                this.anims.create({
                    key: "miner_16_anim",
                    frames: this.anims.generateFrameNumbers("miner_16_spritesheet", {
                        start: 0,
                        end: 15
                    }),
                    frameRate: 8,
                    repeat: -1,
                    hideOnComplete: !1,
                    yoyo: !1
                }),
                this.anims.create({
                    key: "miner_17_anim",
                    frames: this.anims.generateFrameNumbers("miner_17_spritesheet", {
                        start: 0,
                        end: 15
                    }),
                    frameRate: 8,
                    repeat: -1,
                    hideOnComplete: !1,
                    yoyo: !1
                }),
                this.anims.create({
                    key: "miner_18_anim",
                    frames: this.anims.generateFrameNumbers("miner_18_spritesheet", {
                        start: 0,
                        end: 15
                    }),
                    frameRate: 8,
                    repeat: -1,
                    hideOnComplete: !1,
                    yoyo: !1
                }),
                this.anims.create({
                    key: "miner_19_anim",
                    frames: this.anims.generateFrameNumbers("miner_19_spritesheet", {
                        start: 0,
                        end: 15
                    }),
                    frameRate: 12,
                    repeat: -1,
                    hideOnComplete: !1,
                    yoyo: !1
                }),
                this.anims.create({
                    key: "miner_20_anim",
                    frames: this.anims.generateFrameNumbers("miner_20_spritesheet", {
                        start: 0,
                        end: 15
                    }),
                    frameRate: 8,
                    repeat: -1,
                    hideOnComplete: !1,
                    yoyo: !1
                }),
                this.anims.create({
                    key: "miner_21_anim",
                    frames: this.anims.generateFrameNumbers("miner_21_spritesheet", {
                        start: 0,
                        end: 15
                    }),
                    frameRate: 8,
                    repeat: -1,
                    hideOnComplete: !1,
                    yoyo: !1
                }),
                this.anims.create({
                    key: "miner_22_anim",
                    frames: this.anims.generateFrameNumbers("miner_22_spritesheet", {
                        start: 0,
                        end: 15
                    }),
                    frameRate: 8,
                    repeat: -1,
                    hideOnComplete: !1,
                    yoyo: !1
                }),
                this.anims.create({
                    key: "miner_23_anim",
                    frames: this.anims.generateFrameNumbers("miner_23_spritesheet", {
                        start: 0,
                        end: 15
                    }),
                    frameRate: 12,
                    repeat: -1,
                    hideOnComplete: !1,
                    yoyo: !1
                }),
                this.anims.create({
                    key: "miner_24_anim",
                    frames: this.anims.generateFrameNumbers("miner_24_spritesheet", {
                        start: 0,
                        end: 15
                    }),
                    frameRate: 10,
                    repeat: -1,
                    hideOnComplete: !1,
                    yoyo: !1
                }),
                this.anims.create({
                    key: "miner_25_anim",
                    frames: this.anims.generateFrameNumbers("miner_25_spritesheet", {
                        start: 0,
                        end: 15
                    }),
                    frameRate: 9,
                    repeat: -1,
                    hideOnComplete: !1,
                    yoyo: !1
                }),
                this.anims.create({
                    key: "miner_26_anim",
                    frames: this.anims.generateFrameNumbers("miner_26_spritesheet", {
                        start: 0,
                        end: 15
                    }),
                    frameRate: 13,
                    repeat: -1,
                    hideOnComplete: !1,
                    yoyo: !1
                }),
                this.anims.create({
                    key: "miner_27_anim",
                    frames: this.anims.generateFrameNumbers("miner_27_spritesheet", {
                        start: 0,
                        end: 15
                    }),
                    frameRate: 11,
                    repeat: -1,
                    hideOnComplete: !1,
                    yoyo: !1
                }),
                this.anims.create({
                    key: "miner_28_anim",
                    frames: this.anims.generateFrameNumbers("miner_28_spritesheet", {
                        start: 0,
                        end: 15
                    }),
                    frameRate: 11,
                    repeat: -1,
                    hideOnComplete: !1,
                    yoyo: !1
                }),
                this.anims.create({
                    key: "miner_29_anim",
                    frames: this.anims.generateFrameNumbers("miner_29_spritesheet", {
                        start: 0,
                        end: 15
                    }),
                    frameRate: 13,
                    repeat: -1,
                    hideOnComplete: !1,
                    yoyo: !1
                }),
                this.anims.create({
                    key: "miner_14_anim",
                    frames: this.anims.generateFrameNumbers("miner_14_spritesheet", {
                        start: 0,
                        end: 15
                    }),
                    frameRate: 10,
                    repeat: -1,
                    hideOnComplete: !1,
                    yoyo: !1
                }),
                this.anims.create({
                    key: "miner_15_anim",
                    frames: this.anims.generateFrameNumbers("miner_15_spritesheet", {
                        start: 0,
                        end: 15
                    }),
                    frameRate: 10,
                    repeat: -1,
                    hideOnComplete: !1,
                    yoyo: !1
                }),
                this.anims.create({
                    key: "miner_11_anim",
                    frames: this.anims.generateFrameNumbers("miner_11_spritesheet", {
                        start: 0,
                        end: 15
                    }),
                    frameRate: 16,
                    repeat: -1,
                    hideOnComplete: !1,
                    yoyo: !1
                }),
                this.anims.create({
                    key: "miner_12_anim",
                    frames: this.anims.generateFrameNumbers("miner_12_spritesheet", {
                        start: 0,
                        end: 0
                    })
                }),
                this.anims.create({
                    key: "jukebox_animation",
                    frames: this.anims.generateFrameNumbers("jukebox_spritesheet", {
                        start: 0,
                        end: 15
                    }),
                    frameRate: 8,
                    repeat: -1,
                    hideOnComplete: !1,
                    yoyo: !1
                }),
                this.anims.create({
                    key: "generator_animation",
                    frames: this.anims.generateFrameNumbers("generator_spritesheet", {
                        start: 0,
                        end: 15
                    }),
                    frameRate: 13,
                    repeat: -1,
                    hideOnComplete: !1,
                    yoyo: !1
                }),
                this.createTiles(this.currentFacility),
                this.updateOccupiedTiles(this.occupiedTiles);
                let e = this.cameras.main
                  , {roomWidth: i, roomHeight: t} = this.sizeConfig
                  , s = c[this.currentFacility] || c[1]
                  , r = e.width / i * s.zoomXMultiplier
                  , a = e.height / t * s.zoomYMultiplier;
                if (e.setZoom(Math.min(r, a)),
                e.centerOn(i / 2, t / 2),
                e.setBounds(-i * s.xOffsetMultiplier, -t * s.yOffsetMultiplier, 1.1 * i, 1.1 * t),
                this.setSceneIsReady(!0),
                this.currentFacility === b.Hs - 1) {
                    this.input.on("wheel", (e, i, t, s, r) => {
                        let a = this.cameras.main
                          , n = a.zoom;
                        s > 0 ? a.setZoom(Math.max(n - .1, 2)) : a.setZoom(Math.min(n + .1, 3.25))
                    }
                    ),
                    this.input.on("pointerdown", (e, i) => {
                        0 === i.length && (this.isDragging = !0,
                        this.lastPointerPosition = {
                            x: e.x,
                            y: e.y
                        })
                    }
                    ),
                    this.input.on("pointermove", e => {
                        if (this.isDragging && this.lastPointerPosition) {
                            let i = this.cameras.main
                              , t = e.x - this.lastPointerPosition.x
                              , s = e.y - this.lastPointerPosition.y;
                            i.scrollX -= t / i.zoom,
                            i.scrollY -= 1.5 * s / i.zoom,
                            this.lastPointerPosition = {
                                x: e.x,
                                y: e.y
                            }
                        }
                    }
                    ),
                    this.input.on("pointerup", () => {
                        this.isDragging = !1
                    }
                    );
                    let e = this.cameras.main.getBounds();
                    this.cameras.main.setBounds(e.x, e.y, e.width, 1.25 * e.height)
                }
            }
            createTiles(e) {
                this.tileManager && (this.tileManager.createTile(0, 0),
                this.tileManager.createTile(0, 1),
                this.tileManager.createTile(1, 0),
                this.tileManager.createTile(1, 1),
                e > 1 && (this.tileManager.createTile(0, 2),
                this.tileManager.createTile(1, 2),
                this.tileManager.createTile(0, 3),
                this.tileManager.createTile(1, 3)),
                e > 2 && (this.tileManager.createTile(2, 0),
                this.tileManager.createTile(2, 1),
                this.tileManager.createTile(2, 2),
                this.tileManager.createTile(2, 3)),
                e > 3 && (this.tileManager.createTile(3, 0),
                this.tileManager.createTile(3, 1),
                this.tileManager.createTile(3, 2),
                this.tileManager.createTile(3, 3)),
                e > 4 && (this.tileManager.createTile(0, 4),
                this.tileManager.createTile(1, 4),
                this.tileManager.createTile(2, 4),
                this.tileManager.createTile(3, 4)),
                e > 6 && (this.tileManager.createTile(0, 5),
                this.tileManager.createTile(1, 5),
                this.tileManager.createTile(2, 5),
                this.tileManager.createTile(3, 5)))
            }
            handleTileSelection(e) {
                let i = this.selectedTile;
                i && e.tileX === i.tileX && e.tileY === i.tileY ? this.setSelectedTile(null) : this.setSelectedTile(e)
            }
            updateOccupiedTiles(e) {
                if (!this.tileManager)
                    return;
                let i = new Map(this.occupiedTiles.map(e => ["".concat(e.x, ",").concat(e.y), e]))
                  , t = new Map(e.map(e => ["".concat(e.x, ",").concat(e.y), e]));
                this.occupiedTiles.forEach(e => {
                    let i = "".concat(e.x, ",").concat(e.y)
                      , s = t.get(i);
                    if (!s || s.minerType !== e.minerType) {
                        var r;
                        null === (r = this.tileManager) || void 0 === r || r.removeMinerFromTile(e.x, e.y)
                    }
                }
                ),
                e.forEach(e => {
                    let t = "".concat(e.x, ",").concat(e.y)
                      , s = i.get(t);
                    if (!s || s.minerType !== e.minerType) {
                        var r;
                        null === (r = this.tileManager) || void 0 === r || r.addMinerToTile(e.x, e.y, e.minerType)
                    }
                }
                ),
                this.occupiedTiles = e
            }
            updateSelectedTile(e, i) {
                var t, s;
                this.prevSelectedTile = i,
                this.selectedTile = e,
                null === (t = this.glowEffect) || void 0 === t || t.clear(),
                this.selectedTile && (null === (s = this.glowEffect) || void 0 === s || s.apply(this.selectedTile))
            }
            updateGridVisibility(e) {
                var i, t;
                this.isGridVisible = e,
                this.tileManager && this.tileManager.setTilesVisibility(e),
                e ? this.selectedTile && (null === (t = this.glowEffect) || void 0 === t || t.apply(this.selectedTile)) : null === (i = this.glowEffect) || void 0 === i || i.clear()
            }
            constructor(e) {
                super("IsometricScene"),
                this.selectedTile = null,
                this.prevSelectedTile = null,
                this.occupiedTiles = [],
                this.room = null,
                this.tileManager = null,
                this.glowEffect = null,
                this.background = null,
                this.isDragging = !1,
                this.lastPointerPosition = null,
                this.selectedTile = e.selectedTile,
                this.setSelectedTile = e.setSelectedTile,
                this.occupiedTiles = e.occupiedTiles,
                this.currentFacility = e.currentFacility,
                this.isGridVisible = e.isGridVisible,
                this.setSceneIsReady = e.setSceneIsReady,
                this.sizeConfig = function(e, i) {
                    let t = m[e] || m[2];
                    return {
                        roomWidth: t.width * i,
                        roomHeight: t.height * i,
                        tileWidth: 60 * i,
                        tileHeight: 30 * i,
                        resizeFactor: i
                    }
                }(this.currentFacility, 1)
            }
        }
        var T = t(53149)
          , k = t(25371)
          , M = t(1968)
          , C = t(52860)
          , O = t(67925)
          , v = t(32359)
          , S = t(47433);
        let F = {
            0: {
                width: 360,
                height: 274
            },
            1: {
                width: 600,
                height: 500
            },
            2: {
                width: 672,
                height: 560
            },
            3: {
                width: 770,
                height: 640
            }
        }
          , z = e => e < M.EC ? F[0] : e < M.TN ? F[1] : e < M.oz ? F[2] : F[3]
          , H = e => {
            let {hasFacility: i} = e
              , t = (0,
            r.useRef)(null)
              , {setSelectedTile: a, selectedTile: m, setSceneIsReady: l, sceneIsReady: o} = (0,
            h.Z)(e => e)
              , p = (0,
            k.K)(e => e.resources.facilityLevel)
              , g = (0,
            k.K)(e => e.occupiedTiles)
              , {modalState: c} = (0,
            d.a)()
              , _ = "none" !== c.type
              , [f,u] = (0,
            r.useState)(!0)
              , [y,x] = (0,
            r.useState)(2)
              , b = (0,
            O.z)();
            return (0,
            r.useEffect)( () => {
                b < M.EC ? x(0) : b < M.TN ? x(1) : b < M.oz ? x(2) : x(3)
            }
            , [b]),
            (0,
            r.useEffect)( () => {
                if (!i)
                    return;
                l(!1);
                let e = new w({
                    selectedTile: m,
                    setSelectedTile: a,
                    setSceneIsReady: l,
                    occupiedTiles: [],
                    currentFacility: p,
                    isGridVisible: f
                })
                  , s = {
                    type: n().AUTO,
                    width: z(b).width,
                    height: z(b).height,
                    backgroundColor: "#102C39",
                    parent: "game-container",
                    pixelArt: !0,
                    scene: e
                }
                  , r = h.Z.subscribe( (i, t) => {
                    e.updateSelectedTile(i.selectedTile, t.selectedTile)
                }
                );
                return t.current = new (n()).Game(s),
                () => {
                    var e;
                    null === (e = t.current) || void 0 === e || e.destroy(!0),
                    t.current = null,
                    r()
                }
            }
            , [i, y]),
            (0,
            r.useEffect)( () => {
                t.current && o && ( () => {
                    if (!t.current)
                        return;
                    let e = t.current.scene.getScene("IsometricScene");
                    e ? e.updateOccupiedTiles(g) : console.error("scene not found")
                }
                )()
            }
            , [g, o]),
            (0,
            r.useEffect)( () => {
                if (!t.current)
                    return;
                let e = t.current.scene.getScene("IsometricScene");
                e && e.updateGridVisibility && e.updateGridVisibility(f)
            }
            , [f]),
            (0,
            r.useEffect)( () => {
                if (!t.current)
                    return;
                let e = t.current.scene.getScene("IsometricScene");
                e && (_ ? e.input.enabled = !1 : e.input.enabled = !0)
            }
            , [_]),
            (0,
            s.jsxs)(R, {
                children: [(0,
                s.jsx)(P, {
                    id: "game-container",
                    $isModalOpen: _
                }), (0,
                s.jsx)(W, {
                    src: "/images/console.png"
                }), (0,
                s.jsx)(I, {
                    onClick: () => u(!f),
                    src: "/images/icons/grid_button.png"
                }), (0,
                s.jsx)(N, {})]
            })
        }
        ;
        function N() {
            let {setModalState: e} = (0,
            d.a)()
              , {timeInSeconds: i, timeInMinutes: t} = (0,
            b.tZ)()
              , {showToast: r} = (0,
            v.E)()
              , a = (0,
            S.m)();
            return (0,
            k.K)(e => e.resources.facilityLevel) !== b.Hs - 1 && a ? (0,
            s.jsx)(j, {
                onClick: () => {
                    if (i > 0) {
                        r("Must wait ".concat(Number(t).toLocaleString(), " minutes before upgrading"), "error");
                        return
                    }
                    e({
                        type: "upgrade_facility"
                    })
                }
                ,
                src: "/images/icons/upgrade_button.png"
            }) : null
        }
        let W = T.ZP.img.withConfig({
            componentId: "sc-a3b06fa8-0"
        })(["position:absolute;width:860px;height:700px;top:-24px;left:0px;object-fit:contain;object-position:0 0;pointer-events:none;", " ", " ", ""], (0,
        M.nt)("\n    width: 770px;\n    height: 620px;\n    top: -4px;\n    left: 0px;\n  "), (0,
        M.fd)("\n    width: 614px;\n    height: 620px;\n    top: -24px;\n    left: 0px;\n  "), (0,
        M.dn)("\n    width: 420px;\n    height: 330px;\n    top: -20px;\n    left: 0px;\n  "))
          , R = T.ZP.div.withConfig({
            componentId: "sc-a3b06fa8-1"
        })(["position:relative;"])
          , P = T.ZP.div.withConfig({
            componentId: "sc-a3b06fa8-2"
        })(["overflow:hidden;pointer-events:", ";padding-right:24px;padding-bottom:16px;", ""], e => {
            let {$isModalOpen: i} = e;
            return i ? "none" : "auto"
        }
        , (0,
        M.fd)("\n    padding: 0; \n  "))
          , I = T.ZP.img.withConfig({
            componentId: "sc-a3b06fa8-3"
        })(["position:absolute;bottom:54px;left:36px;width:64px;height:43px;cursor:pointer;&:hover{transform:scale(1.025);}&:active{transform:scale(0.985);}transition:transform 0.1s ease-in-out;", ""], (0,
        M.dn)("\n    display: none;\n  "))
          , j = (0,
        T.ZP)(I).withConfig({
            componentId: "sc-a3b06fa8-4"
        })(["position:absolute;width:94px;left:104px;"]);
        function E() {
            let {setModalState: e} = (0,
            d.a)();
            return (0,
            s.jsxs)(G, {
                children: [(0,
                s.jsxs)(Z, {
                    children: [(0,
                    s.jsx)(A, {
                        children: "YOU DONT HAVE A SPACE TO MINE!"
                    }), (0,
                    s.jsx)(C.m, {
                        onClick: () => {
                            e({
                                type: "buy_first_facility"
                            })
                        }
                        ,
                        children: "Buy Facility"
                    })]
                }), (0,
                s.jsx)(W, {
                    src: "/images/console.png"
                })]
            })
        }
        let G = T.ZP.div.withConfig({
            componentId: "sc-a3b06fa8-5"
        })(["", " position:relative;background-color:#102c39;width:770px;height:640px;", " ", " ", ""], (0,
        M.fU)("column", "center", "center"), (0,
        M.nt)("\n    width: 672px;\n    height: 560px;\n  "), (0,
        M.fd)("\n    width: 600px;\n    height: 500px;\n     \n  "), (0,
        M.dn)("\n    width: 360px;\n    height: 274px;\n  "))
          , Z = T.ZP.div.withConfig({
            componentId: "sc-a3b06fa8-6"
        })(["", " width:100%;height:100%;gap:24px;flex:1;"], (0,
        M.fU)("column", "center", "center"))
          , A = T.ZP.h1.withConfig({
            componentId: "sc-a3b06fa8-7"
        })(["font-size:22px;text-align:center;max-width:90%;line-height:1.4;", " ", ""], (0,
        M.fd)("\n    font-size: 16px;\n\n  "), (0,
        M.dn)("\n    font-size: 12px;\n  "));
        var Y = function(e) {
            let {hasFacility: i} = e;
            return i ? (0,
            s.jsx)(H, {
                hasFacility: i
            }) : (0,
            s.jsx)(E, {})
        }
    }
}]);
