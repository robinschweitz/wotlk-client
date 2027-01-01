# Reverse-engineering ledger

Every Lua function and widget method Wow.exe 3.3.5a (12340) registers, from its name/function tables
(`tools/re/api-inventory.py` → `tools/re/wow-api.json`), and how far this client follows it. Made by
`node tools/api-ledger.ts` (run once on the login screen and once in the world). Status: **traced**
(built, and the function's address is cited in src/), **built**, **stub** (a placeholder body),
**missing**, **unchecked** (the page was not on that screen).

Total 2976: traced 435, built 1245, stub 112, missing 1174, unchecked 10.

## Audit queue: built or stub, not traced, by call sites in the interface

| Name | Kind | Wow.exe | Status | Uses |
| --- | --- | --- | --- | --- |
| SetScript | Animation | 0x4a5cc0 | built | 203 |
| SetScript | AnimationGroup | 0x4a7650 | built | 203 |
| GetText | EditBox | 0x975f10 | built | 193 |
| GetName | Font | 0x4a4220 | built | 182 |
| GetName | AnimationGroup | 0x4a8340 | built | 182 |
| GetChecked | CheckButton | 0x976b90 | built | 132 |
| GetParent | AnimationGroup | 0x4a83a0 | built | 120 |
| SetFontObject | Font | 0x4a4280 | built | 64 |
| SetFontObject | ScrollingMessageFrame | 0x972860 | built | 64 |
| SetFontObject | MessageFrame | 0x973d70 | built | 64 |
| SetFontObject | SimpleHTML | 0x974a10 | built | 64 |
| SetFontObject | EditBox | 0x975310 | built | 64 |
| ClearFocus | EditBox | 0x976450 | built | 55 |
| SetWidth | Region | 0x49d480 | built | 53 |
| GetHeight | Region | 0x49d550 | built | 53 |
| SetNormalTexture | Button | 0x977c70 | built | 52 |
| SecureCmdOptionParse | global | 0x564ae0 | built | 51 |
| GetID | Frame | 0x49fab0 | built | 50 |
| SetBackdropColor | Frame | 0x4a1a80 | built | 49 |
| SetMinMaxValues | StatusBar | 0x9713c0 | built | 49 |
| SetMinMaxValues | Slider | 0x971df0 | built | 49 |
| IsShown | Texture | 0x48c610 | built | 47 |
| IsShown | FontString | 0x48d2a0 | built | 47 |
| IsShown | Frame | 0x49fe90 | built | 47 |
| GetTextWidth | Button | 0x9780d0 | built | 44 |
| SetStatusBarColor | StatusBar | 0x971910 | built | 42 |
| Click | Button | 0x978260 | built | 42 |
| IsOwned | GameTooltip | 0x61d210 | built | 41 |
| GetNormalTexture | Button | 0x977c90 | built | 40 |
| SetButtonState | Button | 0x977280 | built | 39 |
| SetHeight | Region | 0x49d620 | built | 36 |
| SetPortraitTexture | global | 0x6113e0 | built | 36 |
| GetTop | Region | 0x49d230 | built | 33 |
| GetBottom | Region | 0x49d2f0 | built | 32 |
| ClearAllPoints | Region | 0x49e010 | built | 31 |
| UnitExists | global | 0x60c2a0 | built | 29 |
| GetAlpha | FontString | 0x48cfc0 | built | 28 |
| GetAlpha | Font | 0x4a4490 | built | 28 |
| GetMinMaxValues | StatusBar | 0x971360 | built | 27 |
| GetMinMaxValues | Slider | 0x971d90 | built | 27 |
| IsEnabled | Slider | 0x972050 | built | 27 |
| IsEnabled | Button | 0x977170 | built | 27 |
| GetRight | Region | 0x49d170 | built | 25 |
| GetWidth | Region | 0x49d3b0 | built | 25 |
| GetNumber | EditBox | 0x976010 | built | 25 |
| UnitIsUnit | global | 0x60c3d0 | built | 24 |
| GetCenter | Region | 0x49cf90 | built | 23 |
| GetMoney | global | 0x60fba0 | built | 23 |
| UnitClass | global | 0x60fec0 | built | 23 |
| GetButtonState | Button | 0x9771d0 | built | 23 |
| GetHighlightTexture | Button | 0x977ee0 | built | 23 |
| GetLeft | Region | 0x49d0b0 | built | 22 |
| GetCombatRating | global | 0x60ddb0 | built | 22 |
| IsShiftKeyDown | global | 0x4dbe10 | built | 21 |
| IsShiftKeyDown | global | 0x514580 | built | 21 |
| SetNumber | EditBox | 0x975f80 | built | 20 |
| CreateTexture | Frame | 0x4a2010 | built | 18 |
| SetAlpha | Font | 0x4a4440 | built | 18 |
| GetScreenWidth | global | 0x4dcc20 | built | 18 |
| IsVoiceChatEnabled | global | 0x4fcbf0 | stub | 18 |
| GetScreenWidth | global | 0x51aef0 | built | 18 |
| SetRotation | PlayerModel | 0x597a10 | built | 18 |
| UnitFactionGroup | global | 0x60d0a0 | built | 18 |
| GetCombatRatingBonus | global | 0x60de70 | built | 18 |
| EnableMouse | Frame | 0x4a0fd0 | built | 17 |
| ClearCursor | global | 0x51a3b0 | built | 17 |
| HasLFGRestrictions | global | 0x52c350 | stub | 17 |
| GetArenaTeam | global | 0x5a3860 | stub | 17 |
| SetNormalFontObject | Button | 0x977340 | built | 17 |
| SetDrawLayer | Texture | 0x48bf30 | built | 16 |
| SetDrawLayer | FontString | 0x48ce70 | built | 16 |
| Screenshot | global | 0x4dc520 | built | 16 |
| Screenshot | global | 0x5150e0 | built | 16 |
| GetItemInfo | global | 0x516c60 | built | 16 |
| RunBinding | global | 0x55fad0 | built | 16 |
| UnitIsConnected | global | 0x60f790 | built | 16 |
| SetVerticalScroll | ScrollFrame | 0x972560 | built | 16 |
| SetFrameStrata | Frame | 0x49e880 | built | 15 |
| StatusDialogClick | global | 0x4dc500 | built | 15 |
| GetCurrentMapContinent | global | 0x544d40 | built | 15 |
| GetBindingKey | global | 0x55e9b0 | built | 15 |
| GetActiveTalentGroup | global | 0x5c5810 | built | 15 |
| HighlightText | EditBox | 0x976080 | built | 15 |
| SetID | Frame | 0x49fb00 | built | 14 |
| Play | Animation | 0x4a4f40 | built | 14 |
| Play | AnimationGroup | 0x4a6ea0 | built | 14 |
| CursorHasItem | global | 0x515100 | built | 14 |
| IsInInstance | global | 0x5156a0 | built | 14 |
| GetCVarDefault | global | 0x4dde10 | built | 13 |
| GetCVarDefault | global | 0x510150 | built | 13 |
| GetBindingAction | global | 0x562550 | built | 13 |
| GetGuildRosterSelection | global | 0x5cafd0 | stub | 13 |
| GetQuestLogTitle | global | 0x5e5cc0 | built | 13 |
| SetJustifyH | FontString | 0x48e360 | built | 12 |
| SetJustifyH | Font | 0x4a4ab0 | built | 12 |
| GetScreenHeight | global | 0x4dcc70 | built | 12 |
| GetScreenHeight | global | 0x51af50 | built | 12 |
| GetQuestIndexForWatch | global | 0x5df780 | built | 12 |
| SetJustifyH | ScrollingMessageFrame | 0x972ce0 | built | 12 |
| SetJustifyH | MessageFrame | 0x974200 | built | 12 |
| SetJustifyH | SimpleHTML | 0x974e90 | built | 12 |
| SetJustifyH | EditBox | 0x975790 | built | 12 |
| GetFontString | Button | 0x9778e0 | built | 12 |
| GetPushedTexture | Button | 0x977cd0 | built | 12 |
| SetShadowOffset | FontString | 0x48dbb0 | built | 11 |
| SetTextHeight | FontString | 0x48ddb0 | built | 11 |
| SetShadowOffset | Font | 0x4a4680 | built | 11 |
| LaunchURL | global | 0x4dc1c0 | built | 11 |
| SendChatMessage | global | 0x50d170 | built | 11 |
| GetCompanionInfo | global | 0x53e2c0 | stub | 11 |
| GetCurrentMapDungeonLevel | global | 0x544fc0 | stub | 11 |
| CloseGossip | global | 0x58aa40 | built | 11 |
| GetOwner | GameTooltip | 0x61d350 | built | 11 |
| SetUnitDebuff | GameTooltip | 0x626350 | built | 11 |
| SetShadowOffset | ScrollingMessageFrame | 0x972b60 | built | 11 |
| SetShadowOffset | MessageFrame | 0x974080 | built | 11 |
| SetShadowOffset | SimpleHTML | 0x974d10 | built | 11 |
| SetShadowOffset | EditBox | 0x975610 | built | 11 |
| SetPushedTexture | Button | 0x977cb0 | built | 11 |
| GetFont | FontString | 0x48d510 | built | 10 |
| GetFont | Font | 0x4a43f0 | built | 10 |
| GetNumShapeshiftForms | global | 0x53c0b0 | built | 10 |
| GetInventoryItemTexture | global | 0x5e9bc0 | built | 10 |
| UnitCanAttack | global | 0x60d730 | built | 10 |
| SetInventoryItem | GameTooltip | 0x62e050 | built | 10 |
| GetFont | ScrollingMessageFrame | 0x972980 | built | 10 |
| GetFont | MessageFrame | 0x973ea0 | built | 10 |
| GetFont | SimpleHTML | 0x974b30 | built | 10 |
| GetFont | EditBox | 0x975430 | built | 10 |
| GetScript | Frame | 0x49eb70 | built | 9 |
| EnableMouseWheel | Frame | 0x4a10d0 | built | 9 |
| GetScript | Animation | 0x4a5bb0 | built | 9 |
| GetScript | AnimationGroup | 0x4a7540 | built | 9 |
| GetNumCompanions | global | 0x53c2a0 | stub | 9 |
| SetMapZoom | global | 0x5469e0 | built | 9 |
| SetBinding | global | 0x563520 | built | 9 |
| GetNumTalentGroups | global | 0x5c5df0 | built | 9 |
| GuildRoster | global | 0x5cb810 | built | 9 |
| GetNumQuestLogEntries | global | 0x5df010 | built | 9 |
| UnitIsPlayer | global | 0x60c4b0 | built | 9 |
| AddTexture | GameTooltip | 0x61d810 | built | 9 |
| GetScrollChild | ScrollFrame | 0x972410 | built | 9 |
| GetStringWidth | FontString | 0x48de90 | built | 8 |
| SetSize | Region | 0x49d7a0 | built | 8 |
| GetCursorPosition | global | 0x4dcb60 | built | 8 |
| JoinPermanentChannel | global | 0x50dac0 | built | 8 |
| GetCursorPosition | global | 0x510a10 | built | 8 |
| ClearPartyAssignment | global | 0x52e400 | built | 8 |
| IsActiveBattlefieldArena | global | 0x549ad0 | stub | 8 |
| SetUnit | PlayerModel | 0x5978e0 | built | 8 |

## 0xa443a8: globals, 30

traced 4, built 18, stub 0, missing 8, unchecked 0

| Name | Wow.exe | Status | Uses |
| --- | --- | --- | --- |
| setglobal | 0x8168d0 | traced |  |
| getglobal | 0x816910 | traced |  |
| strtrim | 0x816960 | built |  |
| strsplit | 0x816a60 | built |  |
| strjoin | 0x816b60 | built |  |
| strreplace | 0x816c40 | missing |  |
| strconcat | 0x816d80 | built |  |
| strlenutf8 | 0x817c70 | built |  |
| issecure | 0x816da0 | built |  |
| issecurevariable | 0x816de0 | built |  |
| forceinsecure | 0x816f00 | built |  |
| securecall | 0x816f30 | built |  |
| hooksecurefunc | 0x817170 | built |  |
| debugload | 0x8e5250 | traced |  |
| debuginfo | 0x8e5250 | traced |  |
| debugprint | 0x8e5250 | missing |  |
| debugdump | 0x8e5250 | missing |  |
| debugbreak | 0x8e5250 | missing |  |
| debughook | 0x8e5250 | missing |  |
| debugtimestamp | 0x8e5250 | missing |  |
| debugprofilestart | 0x817350 | built |  |
| debugprofilestop | 0x817370 | built |  |
| seterrorhandler | 0x8173c0 | built |  |
| geterrorhandler | 0x817420 | built |  |
| date | 0x817450 | built |  |
| time | 0x817650 | built |  |
| difftime | 0x8178a0 | built |  |
| debugstack | 0x8178f0 | built |  |
| debuglocals | 0x819a60 | missing |  |
| scrub | 0x817bf0 | missing |  |

## 0xa475a0: the bit library, 8

traced 0, built 7, stub 0, missing 1, unchecked 0

| Name | Wow.exe | Status | Uses |
| --- | --- | --- | --- |
| bnot | 0x850cc0 | built | 0 |
| band | 0x850d00 | built | 0 |
| bor | 0x850d80 | built | 0 |
| bxor | 0x850e00 | built | 0 |
| lshift | 0x850e80 | built | 0 |
| rshift | 0x850ee0 | built | 0 |
| arshift | 0x850f40 | built | 0 |
| mod | 0x850f90 | missing | 0 |

## 0xa47600: the math library, 27

traced 0, built 27, stub 0, missing 0, unchecked 0

| Name | Wow.exe | Status | Uses |
| --- | --- | --- | --- |
| abs | 0x851040 | built | 0 |
| acos | 0x8511c0 | built | 0 |
| asin | 0x851190 | built | 0 |
| atan2 | 0x851220 | built | 0 |
| atan | 0x8511f0 | built | 0 |
| ceil | 0x851260 | built | 0 |
| cosh | 0x851100 | built | 0 |
| cos | 0x8510d0 | built | 0 |
| deg | 0x851480 | built | 0 |
| exp | 0x851440 | built | 0 |
| floor | 0x851290 | built | 0 |
| fmod | 0x8512c0 | built | 0 |
| frexp | 0x8514e0 | built | 0 |
| ldexp | 0x851520 | built | 0 |
| log10 | 0x851410 | built | 0 |
| log | 0x8513e0 | built | 0 |
| max | 0x8515d0 | built | 0 |
| min | 0x851560 | built | 0 |
| modf | 0x851310 | built | 0 |
| pow | 0x851390 | built | 0 |
| rad | 0x8514b0 | built | 0 |
| random | 0x851640 | built | 0 |
| sinh | 0x8510a0 | built | 0 |
| sin | 0x851070 | built | 0 |
| sqrt | 0x851360 | built | 0 |
| tanh | 0x851160 | built | 0 |
| tan | 0x851130 | built | 0 |

## 0xa47798: the table library, 11

traced 0, built 10, stub 0, missing 1, unchecked 0

| Name | Wow.exe | Status | Uses |
| --- | --- | --- | --- |
| concat | 0x851c30 | built | 0 |
| foreach | 0x851850 | built | 0 |
| foreachi | 0x8517c0 | built | 0 |
| getn | 0x851980 | built | 0 |
| maxn | 0x8518e0 | built | 0 |
| insert | 0x8519e0 | built | 0 |
| remove | 0x851a90 | built | 0 |
| removemulti | 0x851b20 | missing | 0 |
| setn | 0x8519b0 | built | 0 |
| sort | 0x852120 | built | 0 |
| wipe | 0x852180 | built | 0 |

## 0xa478e0: the string library, 15

traced 0, built 15, stub 0, missing 0, unchecked 0

| Name | Wow.exe | Status | Uses |
| --- | --- | --- | --- |
| byte | 0x852800 | built | 0 |
| char | 0x8528d0 | built | 0 |
| dump | 0x8529a0 | built | 0 |
| find | 0x8535b0 | built | 0 |
| format | 0x853c50 | built | 0 |
| gfind | 0x853760 | built | 0 |
| gmatch | 0x853710 | built | 0 |
| gsub | 0x853980 | built | 0 |
| len | 0x852400 | built | 0 |
| lower | 0x852580 | built | 0 |
| match | 0x8535d0 | built | 0 |
| rep | 0x852780 | built | 0 |
| reverse | 0x8524e0 | built | 0 |
| sub | 0x852430 | built | 0 |
| upper | 0x852680 | built | 0 |

## 0xa47c80: globals, 20

traced 0, built 20, stub 0, missing 0, unchecked 0

| Name | Wow.exe | Status | Uses |
| --- | --- | --- | --- |
| assert | 0x854810 | built |  |
| collectgarbage | 0x8545c0 | built |  |
| error | 0x854210 | built |  |
| gcinfo | 0x854590 | built |  |
| getfenv | 0x8543e0 | built |  |
| getmetatable | 0x854270 | built |  |
| loadstring | 0x8547b0 | built |  |
| next | 0x854690 | built |  |
| pcall | 0x854980 | built |  |
| rawequal | 0x8544d0 | built |  |
| rawget | 0x854510 | built |  |
| rawset | 0x854550 | built |  |
| select | 0x8548f0 | built |  |
| setfenv | 0x854430 | built |  |
| setmetatable | 0x8542c0 | built |  |
| tonumber | 0x854100 | built |  |
| tostring | 0x854a20 | built |  |
| type | 0x854660 | built |  |
| unpack | 0x854860 | built |  |
| xpcall | 0x8549d0 | built |  |

## 0xa47d28: the coroutine library, 6

traced 0, built 6, stub 0, missing 0, unchecked 0

| Name | Wow.exe | Status | Uses |
| --- | --- | --- | --- |
| create | 0x854da0 | built | 0 |
| resume | 0x854cb0 | built | 0 |
| running | 0x854f20 | built | 0 |
| status | 0x854e50 | built | 0 |
| wrap | 0x854e00 | built | 0 |
| yield | 0x854e30 | built | 0 |

## 0xac1028: Texture methods, 29

traced 8, built 15, stub 0, missing 6, unchecked 0

| Name | Wow.exe | Status | Uses |
| --- | --- | --- | --- |
| IsObjectType | 0x48be30 | built |  |
| GetObjectType | 0x48bde0 | built |  |
| GetDrawLayer | 0x48bee0 | built |  |
| SetDrawLayer | 0x48bf30 | built | 16 |
| GetBlendMode | 0x48bff0 | built |  |
| SetBlendMode | 0x48c040 | built | 6 |
| GetVertexColor | 0x48c0e0 | traced | 5 |
| SetVertexColor | 0x48c1c0 | traced | 385 |
| SetGradient | 0x48c240 | built |  |
| SetGradientAlpha | 0x48c310 | built |  |
| SetAlpha | 0x48c3e0 | traced | 18 |
| GetAlpha | 0x48c4c0 | traced | 28 |
| Show | 0x48c530 | traced | 160 |
| Hide | 0x48c570 | traced | 238 |
| IsVisible | 0x48c5b0 | built | 1 |
| IsShown | 0x48c610 | built | 47 |
| GetTexture | 0x48c670 | built | 2 |
| SetTexture | 0x48c6f0 | traced | 500 |
| GetTexCoord | 0x48c7f0 | built |  |
| SetTexCoord | 0x48e170 | traced | 262 |
| SetRotation | 0x48c860 | missing | 18 |
| SetDesaturated | 0x48c9a0 | built | 3 |
| IsDesaturated | 0x48ca30 | built |  |
| SetNonBlocking | 0x48caa0 | built |  |
| GetNonBlocking | 0x48cb00 | missing |  |
| SetHorizTile | 0x48cb60 | missing |  |
| GetHorizTile | 0x48cbc0 | missing |  |
| SetVertTile | 0x48cc30 | missing |  |
| GetVertTile | 0x48cc90 | missing |  |

## 0xac1118: FontString methods, 41

traced 11, built 28, stub 0, missing 2, unchecked 0

| Name | Wow.exe | Status | Uses |
| --- | --- | --- | --- |
| IsObjectType | 0x48cd70 | built |  |
| GetObjectType | 0x48cd20 | built |  |
| GetDrawLayer | 0x48ce20 | built |  |
| SetDrawLayer | 0x48ce70 | built | 16 |
| SetVertexColor | 0x48cf30 | traced | 385 |
| GetAlpha | 0x48cfc0 | built | 28 |
| SetAlpha | 0x48d030 | traced | 18 |
| SetAlphaGradient | 0x48d0f0 | built | 3 |
| Show | 0x48d1c0 | traced | 160 |
| Hide | 0x48d200 | traced | 238 |
| IsVisible | 0x48d240 | built | 1 |
| IsShown | 0x48d2a0 | built | 47 |
| GetFontObject | 0x48d300 | built | 6 |
| SetFontObject | 0x48d380 | traced | 64 |
| GetFont | 0x48d510 | built | 10 |
| SetFont | 0x48d5b0 | built | 5 |
| GetText | 0x48d730 | traced | 193 |
| GetFieldSize | 0x48bc70 | traced | 1 |
| SetText | 0x48d780 | traced | 1392 |
| SetFormattedText | 0x48d800 | traced | 161 |
| GetTextColor | 0x48d890 | traced | 6 |
| SetTextColor | 0x48d970 | traced | 271 |
| GetShadowColor | 0x48d9e0 | built |  |
| SetShadowColor | 0x48dab0 | built |  |
| GetShadowOffset | 0x48db20 | built |  |
| SetShadowOffset | 0x48dbb0 | built | 11 |
| GetSpacing | 0x48dca0 | built | 1 |
| SetSpacing | 0x48dd00 | built | 1 |
| SetTextHeight | 0x48ddb0 | built | 11 |
| GetStringWidth | 0x48de90 | built | 8 |
| GetStringHeight | 0x48df00 | built |  |
| GetJustifyH | 0x48df70 | built |  |
| SetJustifyH | 0x48e360 | built | 12 |
| GetJustifyV | 0x48dfc0 | built |  |
| SetJustifyV | 0x48e430 | built |  |
| CanNonSpaceWrap | 0x48e010 | built |  |
| SetNonSpaceWrap | 0x48e500 | built |  |
| CanWordWrap | 0x48e080 | built |  |
| SetWordWrap | 0x48e580 | built |  |
| GetIndentedWordWrap | 0x48e600 | missing |  |
| SetIndentedWordWrap | 0x48e0e0 | missing |  |

## 0xac1480: Region methods, 25

traced 2, built 22, stub 0, missing 1, unchecked 0

| Name | Wow.exe | Status | Uses |
| --- | --- | --- | --- |
| IsProtected | 0x49cad0 | built |  |
| CanChangeProtectedState | 0x49cb60 | built |  |
| SetParent | 0x49cbd0 | built | 1 |
| GetRect | 0x49ce50 | built |  |
| GetCenter | 0x49cf90 | built | 23 |
| GetLeft | 0x49d0b0 | built | 22 |
| GetRight | 0x49d170 | built | 25 |
| GetTop | 0x49d230 | built | 33 |
| GetBottom | 0x49d2f0 | built | 32 |
| GetWidth | 0x49d3b0 | built | 25 |
| SetWidth | 0x49d480 | built | 53 |
| GetHeight | 0x49d550 | built | 53 |
| SetHeight | 0x49d620 | built | 36 |
| SetSize | 0x49d7a0 | built | 8 |
| GetSize | 0x49d6f0 | built |  |
| GetNumPoints | 0x49d8b0 | built |  |
| GetPoint | 0x49d950 | built | 2 |
| SetPoint | 0x49db10 | traced | 81 |
| SetAllPoints | 0x49de40 | built | 1 |
| ClearAllPoints | 0x49e010 | built | 31 |
| CreateAnimationGroup | 0x49e350 | built |  |
| GetAnimationGroups | 0x49e260 | built |  |
| StopAnimating | 0x49e070 | built | 2 |
| IsDragging | 0x49e0b0 | missing |  |
| IsMouseOver | 0x49e100 | traced | 57 |

## 0xac1550: Frame methods, 85

traced 24, built 46, stub 0, missing 15, unchecked 0

| Name | Wow.exe | Status | Uses |
| --- | --- | --- | --- |
| GetTitleRegion | 0x49e5b0 | missing |  |
| CreateTitleRegion | 0x49e630 | missing |  |
| CreateTexture | 0x4a2010 | built | 18 |
| CreateFontString | 0x4a2240 | built | 2 |
| GetBoundsRect | 0x49e700 | missing | 1 |
| GetNumRegions | 0x4a1e80 | built |  |
| GetRegions | 0x4a1f10 | built | 1 |
| GetNumChildren | 0x4a2490 | built |  |
| GetChildren | 0x4a2510 | built |  |
| GetFrameStrata | 0x49e830 | built |  |
| SetFrameStrata | 0x49e880 | built | 15 |
| GetFrameLevel | 0x49e980 | built | 3 |
| SetFrameLevel | 0x49e9d0 | traced | 4 |
| HasScript | 0x49eab0 | built | 2 |
| GetScript | 0x49eb70 | built | 9 |
| SetScript | 0x49ec80 | traced | 203 |
| HookScript | 0x49edb0 | built |  |
| RegisterEvent | 0x49efe0 | traced | 1013 |
| UnregisterEvent | 0x49f060 | traced | 122 |
| RegisterAllEvents | 0x49f0e0 | traced | 1 |
| UnregisterAllEvents | 0x49f120 | built | 2 |
| IsEventRegistered | 0x49f160 | built | 1 |
| AllowAttributeChanges | 0x49f210 | traced | 1 |
| CanChangeAttribute | 0x49f260 | missing |  |
| GetAttribute | 0x49f2d0 | traced |  |
| SetAttribute | 0x49f610 | built |  |
| GetEffectiveScale | 0x49f790 | built |  |
| GetScale | 0x49f7d0 | built |  |
| SetScale | 0x49f820 | built | 1 |
| GetEffectiveAlpha | 0x49f900 | missing |  |
| GetAlpha | 0x49f980 | traced | 28 |
| SetAlpha | 0x49f9e0 | traced | 18 |
| GetID | 0x49fab0 | built | 50 |
| SetID | 0x49fb00 | built | 14 |
| SetToplevel | 0x49fbb0 | built | 1 |
| IsToplevel | 0x49fc30 | built |  |
| EnableDrawLayer | 0x49fc90 | missing |  |
| DisableDrawLayer | 0x49fd00 | missing |  |
| Show | 0x49fd70 | traced | 160 |
| Hide | 0x49fdd0 | traced | 238 |
| IsVisible | 0x49fe30 | built | 1 |
| IsShown | 0x49fe90 | built | 47 |
| Raise | 0x49fef0 | built | 6 |
| Lower | 0x49ff50 | built |  |
| GetHitRectInsets | 0x49ffb0 | built |  |
| SetHitRectInsets | 0x4a0090 | built | 5 |
| GetClampRectInsets | 0x4a0230 | built |  |
| SetClampRectInsets | 0x4a0310 | built | 5 |
| GetMinResize | 0x4a0480 | traced |  |
| SetMinResize | 0x4a0520 | traced | 2 |
| GetMaxResize | 0x4a0640 | traced |  |
| SetMaxResize | 0x4a06e0 | traced |  |
| SetMovable | 0x4a0800 | built | 4 |
| IsMovable | 0x4a0850 | built |  |
| SetDontSavePosition | 0x4a08c0 | missing |  |
| GetDontSavePosition | 0x4a0910 | missing |  |
| SetResizable | 0x4a0980 | traced | 2 |
| IsResizable | 0x4a09d0 | traced |  |
| StartMoving | 0x4a0a40 | traced | 22 |
| StartSizing | 0x4a0b10 | traced | 1 |
| StopMovingOrSizing | 0x4a0c20 | traced | 22 |
| SetUserPlaced | 0x4a0c70 | traced | 7 |
| IsUserPlaced | 0x4a0d00 | traced | 9 |
| SetClampedToScreen | 0x4a0d70 | built |  |
| IsClampedToScreen | 0x4a0dc0 | built |  |
| RegisterForDrag | 0x4a0e20 | traced | 36 |
| EnableKeyboard | 0x4a0ec0 | built | 4 |
| IsKeyboardEnabled | 0x4a0f60 | built |  |
| EnableMouse | 0x4a0fd0 | built | 17 |
| IsMouseEnabled | 0x4a1060 | built |  |
| EnableMouseWheel | 0x4a10d0 | built | 9 |
| IsMouseWheelEnabled | 0x4a1160 | built |  |
| EnableJoystick | 0x4a11d0 | missing |  |
| IsJoystickEnabled | 0x4a1260 | missing |  |
| GetBackdrop | 0x4a12d0 | missing |  |
| SetBackdrop | 0x4a15a0 | built | 3 |
| GetBackdropColor | 0x4a19a0 | built |  |
| SetBackdropColor | 0x4a1a80 | built | 49 |
| GetBackdropBorderColor | 0x4a1af0 | built |  |
| SetBackdropBorderColor | 0x4a1bd0 | traced | 77 |
| SetDepth | 0x4a1c40 | missing |  |
| GetDepth | 0x4a1cc0 | missing |  |
| GetEffectiveDepth | 0x4a1d20 | missing |  |
| IgnoreDepth | 0x4a1d80 | built | 1 |
| IsIgnoringDepth | 0x4a1e00 | built |  |

## 0xac1818: Font methods, 24

traced 1, built 21, stub 0, missing 2, unchecked 0

| Name | Wow.exe | Status | Uses |
| --- | --- | --- | --- |
| GetObjectType | 0x4a4120 | built |  |
| IsObjectType | 0x4a4170 | built |  |
| GetName | 0x4a4220 | built | 182 |
| SetFontObject | 0x4a4280 | built | 64 |
| GetFontObject | 0x4a42d0 | built | 6 |
| CopyFontObject | 0x4a4350 | built |  |
| SetFont | 0x4a43a0 | built | 5 |
| GetFont | 0x4a43f0 | built | 10 |
| SetAlpha | 0x4a4440 | built | 18 |
| GetAlpha | 0x4a4490 | built | 28 |
| SetTextColor | 0x4a4500 | traced | 271 |
| GetTextColor | 0x4a4590 | built | 6 |
| SetShadowColor | 0x4a45e0 | built |  |
| GetShadowColor | 0x4a4630 | built |  |
| SetShadowOffset | 0x4a4680 | built | 11 |
| GetShadowOffset | 0x4a46d0 | built |  |
| SetSpacing | 0x4a4720 | built | 1 |
| GetSpacing | 0x4a4770 | built | 1 |
| SetJustifyH | 0x4a4ab0 | built | 12 |
| GetJustifyH | 0x4a47e0 | built |  |
| SetJustifyV | 0x4a4b00 | built |  |
| GetJustifyV | 0x4a4840 | built |  |
| SetIndentedWordWrap | 0x4a4b50 | missing |  |
| GetIndentedWordWrap | 0x4a48a0 | missing |  |

## 0xac18e0: Animation methods, 31

traced 0, built 29, stub 0, missing 2, unchecked 0

| Name | Wow.exe | Status | Uses |
| --- | --- | --- | --- |
| Play | 0x4a4f40 | built | 14 |
| Pause | 0x4a4f80 | built |  |
| Stop | 0x4a4fc0 | built | 7 |
| IsDone | 0x4a5000 | built |  |
| IsPlaying | 0x4a5060 | built | 1 |
| IsPaused | 0x4a50b0 | built |  |
| IsStopped | 0x4a5100 | built |  |
| IsDelaying | 0x4a5150 | built |  |
| GetElapsed | 0x4a5610 | built |  |
| SetStartDelay | 0x4a51a0 | built | 5 |
| GetStartDelay | 0x4a5220 | built |  |
| SetEndDelay | 0x4a5260 | built |  |
| GetEndDelay | 0x4a52e0 | built |  |
| SetDuration | 0x4a5320 | built | 1 |
| GetDuration | 0x4a53a0 | built |  |
| GetSmoothProgress | 0x4a53e0 | built | 1 |
| SetSmoothProgress | 0x4a5430 | missing |  |
| GetProgress | 0x4a54b0 | built |  |
| GetProgressWithDelay | 0x4a5500 | built |  |
| SetMaxFramerate | 0x4a5550 | built |  |
| GetMaxFramerate | 0x4a55d0 | built |  |
| SetOrder | 0x4a5660 | built |  |
| GetOrder | 0x4a56f0 | built |  |
| SetSmoothing | 0x4a5740 | built |  |
| GetSmoothing | 0x4a5810 | built |  |
| SetParent | 0x4a5880 | missing | 1 |
| GetRegionParent | 0x4a5a70 | built | 2 |
| HasScript | 0x4a5af0 | built | 2 |
| GetScript | 0x4a5bb0 | built | 9 |
| SetScript | 0x4a5cc0 | built | 203 |
| HookScript | 0x4a5df0 | built |  |

## 0xac19f0: Rotation methods, 6

traced 0, built 6, stub 0, missing 0, unchecked 0

| Name | Wow.exe | Status | Uses |
| --- | --- | --- | --- |
| SetOrigin | 0x4a61f0 | built |  |
| GetOrigin | 0x4a62c0 | built |  |
| SetDegrees | 0x4a6340 | built |  |
| GetDegrees | 0x4a63c0 | built |  |
| SetRadians | 0x4a6410 | built |  |
| GetRadians | 0x4a6490 | built |  |

## 0xac1a24: Scale methods, 4

traced 0, built 4, stub 0, missing 0, unchecked 0

| Name | Wow.exe | Status | Uses |
| --- | --- | --- | --- |
| SetOrigin | 0x4a6500 | built |  |
| GetOrigin | 0x4a65d0 | built |  |
| SetScale | 0x4a6650 | built | 1 |
| GetScale | 0x4a6700 | built |  |

## 0xac1a48: ControlPoint methods, 5

traced 0, built 0, stub 0, missing 0, unchecked 5

| Name | Wow.exe | Status | Uses |
| --- | --- | --- | --- |
| SetParent | 0x4a6790 | unchecked | 1 |
| SetOffset | 0x4a6980 | unchecked | 1 |
| GetOffset | 0x4a6a70 | unchecked |  |
| SetOrder | 0x4a6b10 | unchecked |  |
| GetOrder | 0x4a6ba0 | unchecked |  |

## 0xac1a74: Path methods, 5

traced 0, built 0, stub 0, missing 0, unchecked 5

| Name | Wow.exe | Status | Uses |
| --- | --- | --- | --- |
| SetCurve | 0x4a6c10 | unchecked |  |
| GetCurve | 0x4a6cd0 | unchecked |  |
| GetControlPoints | 0x4a79d0 | unchecked |  |
| CreateControlPoint | 0x4a7bf0 | unchecked |  |
| GetMaxOrder | 0x4a6d20 | unchecked |  |

## 0xac1ab8: AnimationGroup methods, 26

traced 0, built 25, stub 0, missing 1, unchecked 0

| Name | Wow.exe | Status | Uses |
| --- | --- | --- | --- |
| Play | 0x4a6ea0 | built | 14 |
| Pause | 0x4a6ee0 | built |  |
| Stop | 0x4a6f20 | built | 7 |
| Finish | 0x4a6f60 | built |  |
| GetProgress | 0x4a6fa0 | built |  |
| IsDone | 0x4a6ff0 | built |  |
| IsPlaying | 0x4a7aa0 | built | 1 |
| IsPaused | 0x4a7040 | built |  |
| IsPendingFinish | 0x4a7090 | built |  |
| GetDuration | 0x4a70e0 | built |  |
| SetLooping | 0x4a7130 | built |  |
| GetLooping | 0x4a71f0 | built |  |
| GetLoopState | 0x4a7240 | built |  |
| GetMaxOrder | 0x4a7290 | missing |  |
| SetInitialOffset | 0x4a72f0 | built |  |
| GetInitialOffset | 0x4a73e0 | built |  |
| GetAnimations | 0x4a7b00 | built |  |
| CreateAnimation | 0x4a7e00 | built |  |
| HasScript | 0x4a7480 | built | 2 |
| GetScript | 0x4a7540 | built | 9 |
| SetScript | 0x4a7650 | built | 203 |
| HookScript | 0x4a7780 | built |  |
| GetObjectType | 0x4a8240 | built |  |
| IsObjectType | 0x4a8290 | built |  |
| GetName | 0x4a8340 | built | 182 |
| GetParent | 0x4a83a0 | built | 120 |

## 0xac3e00: globals (GlueXML), 113

traced 0, built 70, stub 0, missing 43, unchecked 0

| Name | Wow.exe | Status | Uses |
| --- | --- | --- | --- |
| IsShiftKeyDown | 0x4dbe10 | built | 21 |
| GetBuildInfo | 0x4dbe60 | built | 1 |
| GetLocale | 0x4dbfd0 | built | 2 |
| GetSavedAccountName | 0x4dd5d0 | built | 5 |
| SetSavedAccountName | 0x4dbec0 | built | 3 |
| GetUsesToken | 0x4dbf10 | built | 2 |
| SetUsesToken | 0x4dbf30 | built | 2 |
| GetSavedAccountList | 0x4dd5f0 | built | 3 |
| SetSavedAccountList | 0x4dbf80 | built | 3 |
| SetCurrentScreen | 0x4dc000 | built | 1 |
| QuitGame | 0x4dc050 | built | 3 |
| QuitGameAndRunLauncher | 0x4dc060 | missing | 1 |
| PlayGlueMusic | 0x4dc070 | built | 3 |
| PlayCreditsMusic | 0x4dc150 | built | 1 |
| StopGlueMusic | 0x4dc1a0 | built | 2 |
| GetMovieResolution | 0x4dd610 | missing | 1 |
| GetScreenWidth | 0x4dcc20 | built | 18 |
| GetScreenHeight | 0x4dcc70 | built | 12 |
| LaunchURL | 0x4dc1c0 | built | 11 |
| ShowTOSNotice | 0x4dd680 | built | 1 |
| TOSAccepted | 0x4dd6c0 | built | 2 |
| AcceptTOS | 0x4dc210 | built | 1 |
| ShowEULANotice | 0x4dd700 | built | 1 |
| EULAAccepted | 0x4dd740 | built | 1 |
| AcceptEULA | 0x4dc220 | built | 1 |
| ShowTerminationWithoutNoticeNotice | 0x4dd780 | built | 1 |
| TerminationWithoutNoticeAccepted | 0x4dd7c0 | built | 1 |
| AcceptTerminationWithoutNotice | 0x4dc230 | built | 1 |
| ShowScanningNotice | 0x4dd800 | built | 1 |
| ScanningAccepted | 0x4dd840 | built | 1 |
| AcceptScanning | 0x4dc240 | built | 1 |
| ShowContestNotice | 0x4dd880 | built | 1 |
| ContestAccepted | 0x4dd8c0 | built | 1 |
| AcceptContest | 0x4dc250 | built | 1 |
| DefaultServerLogin | 0x4dc260 | built | 1 |
| StatusDialogClick | 0x4dc500 | built | 15 |
| GetServerName | 0x4dd900 | built | 3 |
| DisconnectFromServer | 0x4dda10 | built | 2 |
| IsConnectedToServer | 0x4dda50 | built | 2 |
| EnterWorld | 0x4dc510 | built | 1 |
| Screenshot | 0x4dc520 | built | 16 |
| PatchDownloadProgress | 0x4dda90 | missing | 2 |
| PatchDownloadCancel | 0x4dc540 | missing | 1 |
| PatchDownloadApply | 0x4dc550 | missing | 1 |
| GetNumAddOns | 0x511200 | built | 5 |
| GetAddOnInfo | 0x4dc560 | missing | 5 |
| LaunchAddOnURL | 0x4dc720 | built | 1 |
| GetAddOnDependencies | 0x4ddac0 | missing | 1 |
| GetAddOnEnableState | 0x4dc7c0 | missing | 1 |
| EnableAddOn | 0x4dc8a0 | missing | 1 |
| EnableAllAddOns | 0x4dc960 | missing | 1 |
| DisableAddOn | 0x4dc9b0 | missing | 2 |
| DisableAllAddOns | 0x4dca70 | missing | 2 |
| SaveAddOns | 0x4dcac0 | missing | 1 |
| ResetAddOns | 0x4dcad0 | missing | 1 |
| IsAddonVersionCheckEnabled | 0x4dcae0 | built | 2 |
| SetAddonVersionCheck | 0x4dcb20 | built | 3 |
| GetCursorPosition | 0x4dcb60 | built | 8 |
| ShowCursor | 0x4ddb90 | built | 2 |
| HideCursor | 0x4ddbb0 | built | 1 |
| GetBillingTimeRemaining | 0x4ddbd0 | missing | 1 |
| GetBillingPlan | 0x4ddc60 | missing | 1 |
| GetBillingTimeRested | 0x511c40 | missing | 6 |
| SurveyNotificationDone | 0x4dccc0 | missing | 1 |
| PINEntered | 0x4dc2d0 | missing | 1 |
| PlayGlueAmbience | 0x4dc0c0 | built | 6 |
| StopGlueAmbience | 0x4dc130 | built | 4 |
| GetCreditsText | 0x4dcd60 | missing | 1 |
| GetAccountExpansionLevel | 0x4ddc20 | missing | 1 |
| GetClientExpansionLevel | 0x4dcbf0 | built | 2 |
| MatrixEntered | 0x4dc3a0 | missing | 1 |
| MatrixRevert | 0x4dc420 | missing | 1 |
| MatrixCommit | 0x4dc430 | missing | 1 |
| GetMatrixCoordinates | 0x4dc440 | missing | 1 |
| ScanDLLStart | 0x4dccf0 | missing | 1 |
| ScanDLLContinueAnyway | 0x4dcdf0 | missing | 3 |
| IsScanDLLFinished | 0x4dce00 | built | 1 |
| IsWindowsClient | 0x4dce40 | built | 1 |
| IsMacClient | 0x510b90 | built | 7 |
| IsLinuxClient | 0x510b90 | built |  |
| SetRealmSplitState | 0x4de250 | missing | 1 |
| RequestRealmSplitInfo | 0x4de2e0 | built | 1 |
| CancelLogin | 0x4dce60 | built | 6 |
| GetCVar | 0x4ddd10 | built | 6 |
| GetCVarBool | 0x4ddd90 | built | 1 |
| SetCVar | 0x4dce70 | built | 3 |
| GetCVarDefault | 0x4dde10 | built | 13 |
| GetCVarMin | 0x4ddea0 | built | 1 |
| GetCVarMax | 0x4ddf80 | built | 1 |
| GetCVarAbsoluteMin | 0x4de090 | missing |  |
| GetCVarAbsoluteMax | 0x4de130 | missing |  |
| GetChangedOptionWarnings | 0x4de1f0 | built | 1 |
| AcceptChangedOptionWarnings | 0x4dcf20 | missing | 1 |
| ShowChangedOptionWarnings | 0x4dcf30 | built | 1 |
| TokenEntered | 0x4dc4d0 | built | 2 |
| GetNumDeclensionSets | 0x4dcf70 | missing |  |
| DeclineName | 0x4dd020 | missing |  |
| GetNumGameAccounts | 0x4dd130 | missing | 4 |
| GetGameAccountInfo | 0x4dd1c0 | missing | 3 |
| SetGameAccount | 0x4dd2b0 | missing | 1 |
| StopAllSFX | 0x4dd380 | built | 2 |
| SetClearConfigData | 0x4dd3b0 | missing | 2 |
| RestartGx | 0x4dd400 | missing | 1 |
| RestoreVideoResolutionDefaults | 0x510dc0 | missing | 1 |
| RestoreVideoEffectsDefaults | 0x510dd0 | missing | 1 |
| RestoreVideoStereoDefaults | 0x4dd420 | missing | 1 |
| IsStreamingMode | 0x4dd430 | missing |  |
| IsStreamingTrial | 0x4dd440 | built | 2 |
| IsConsoleActive | 0x4dd450 | missing |  |
| RunScript | 0x4dd490 | built | 1 |
| ReadyForAccountDataTimes | 0x4de390 | built | 1 |
| IsTrialAccount | 0x4dd4d0 | built | 2 |
| IsSystemSupported | 0x4dd540 | built | 1 |

## 0xac4190: globals (GlueXML), 14

traced 0, built 1, stub 0, missing 13, unchecked 0

| Name | Wow.exe | Status | Uses |
| --- | --- | --- | --- |
| RequestRealmList | 0x4de430 | missing | 2 |
| RealmListUpdateRate | 0x4de450 | missing | 4 |
| CancelRealmListQuery | 0x4de4b0 | missing | 1 |
| GetNumRealms | 0x4deaf0 | missing | 2 |
| GetRealmInfo | 0x4debc0 | missing | 2 |
| ChangeRealm | 0x4defb0 | missing | 5 |
| GetRealmCategories | 0x4df110 | missing | 3 |
| SetPreferredInfo | 0x4df3a0 | missing | 3 |
| SortRealms | 0x4df420 | missing | 4 |
| GetSelectedCategory | 0x4df4f0 | missing | 1 |
| RealmListDialogCancelled | 0x4de4c0 | missing | 1 |
| IsInvalidTournamentRealmCategory | 0x4df1c0 | missing | 1 |
| IsTournamentRealmCategory | 0x4df270 | missing | 2 |
| IsInvalidLocale | 0x4df2f0 | built | 2 |

## 0xac4228: globals (GlueXML), 32

traced 26, built 0, stub 0, missing 6, unchecked 0

| Name | Wow.exe | Status | Uses |
| --- | --- | --- | --- |
| SetCharCustomizeFrame | 0x4e05b0 | traced | 1 |
| SetCharCustomizeBackground | 0x4e0620 | traced | 1 |
| ResetCharCustomize | 0x4e2460 | traced | 1 |
| GetNameForRace | 0x4e0670 | traced | 2 |
| GetFactionForRace | 0x4e06f0 | traced | 5 |
| GetAvailableRaces | 0x4e1880 | traced | 2 |
| GetAvailableClasses | 0x4e0830 | traced | 3 |
| GetClassesForRace | 0x4e19a0 | traced |  |
| GetHairCustomization | 0x4e0900 | traced | 1 |
| GetFacialHairCustomization | 0x4e0970 | traced |  |
| GetSelectedRace | 0x4e09f0 | traced | 5 |
| GetSelectedSex | 0x4e0a30 | traced | 8 |
| GetSelectedClass | 0x4e0a60 | traced | 6 |
| SetSelectedRace | 0x4e2470 | traced | 1 |
| SetSelectedSex | 0x4e1a60 | traced | 2 |
| SetSelectedClass | 0x4e1ac0 | traced | 1 |
| UpdateCustomizationBackground | 0x4e24e0 | traced |  |
| UpdateCustomizationScene | 0x4dfc90 | traced | 1 |
| CycleCharCustomization | 0x4e0b50 | traced | 2 |
| RandomizeCharCustomization | 0x4e1b60 | traced | 1 |
| GetCharacterCreateFacing | 0x4e0be0 | traced | 4 |
| SetCharacterCreateFacing | 0x4e0c10 | traced | 5 |
| GetRandomName | 0x4dfca0 | missing | 1 |
| CreateCharacter | 0x4e0c60 | traced | 2 |
| CustomizeExistingCharacter | 0x4e2500 | missing | 1 |
| PaidChange_GetPreviousRaceIndex | 0x608560 | missing |  |
| PaidChange_GetCurrentRaceIndex | 0x4e0ca0 | missing | 4 |
| PaidChange_GetCurrentClassIndex | 0x4e0cd0 | missing | 2 |
| PaidChange_GetName | 0x4e1b70 | missing | 1 |
| IsRaceClassValid | 0x4e0d00 | traced | 4 |
| IsRaceClassRestricted | 0x4dfa70 | traced |  |
| GetCreateBackgroundModel | 0x4e0dd0 | traced | 1 |

## 0xac4378: globals (GlueXML), 13

traced 5, built 6, stub 0, missing 2, unchecked 0

| Name | Wow.exe | Status | Uses |
| --- | --- | --- | --- |
| SetCharSelectModelFrame | 0x4e2f60 | traced | 1 |
| SetCharSelectBackground | 0x4e44e0 | traced | 1 |
| GetCharacterListUpdate | 0x4e4530 | built | 1 |
| GetNumCharacters | 0x4e3140 | built | 5 |
| GetCharacterInfo | 0x4e3170 | built | 6 |
| SelectCharacter | 0x4e4580 | traced | 1 |
| DeleteCharacter | 0x4e33a0 | traced | 2 |
| RenameCharacter | 0x4e3410 | missing | 2 |
| DeclineCharacter | 0x4e3530 | missing |  |
| UpdateSelectionCustomizationScene | 0x4e2fd0 | built | 1 |
| GetCharacterSelectFacing | 0x4e3000 | built | 4 |
| SetCharacterSelectFacing | 0x4e3030 | traced | 3 |
| GetSelectBackgroundModel | 0x4e3620 | built | 1 |

## 0xac465c: ModelFFX methods, 4

traced 4, built 0, stub 0, missing 0, unchecked 0

| Name | Wow.exe | Status | Uses |
| --- | --- | --- | --- |
| ResetLights | 0x4e6be0 | traced | 1 |
| AddLight | 0x4e6c60 | traced |  |
| AddCharacterLight | 0x4e6d60 | traced |  |
| AddPetLight | 0x4e6e60 | traced |  |

## 0xac7a58: globals, 89

traced 9, built 33, stub 7, missing 40, unchecked 0

| Name | Wow.exe | Status | Uses |
| --- | --- | --- | --- |
| SendChatMessage | 0x50d170 | built | 11 |
| SendAddonMessage | 0x500560 | traced |  |
| SendSystemMessage | 0x50d8a0 | missing | 1 |
| GetNumLanguages | 0x500760 | built | 1 |
| GetLanguageByIndex | 0x500810 | built | 3 |
| GetDefaultLanguage | 0x500910 | built | 4 |
| DoEmote | 0x500980 | traced | 4 |
| LoggingChat | 0x4fbd00 | traced | 3 |
| LoggingCombat | 0x4fbd20 | traced | 3 |
| JoinChannelByName | 0x50daa0 | built |  |
| JoinTemporaryChannel | 0x50daa0 | built |  |
| JoinPermanentChannel | 0x50dac0 | built | 8 |
| LeaveChannelByName | 0x5096d0 | built | 1 |
| ListChannelByName | 0x4fe630 | missing | 1 |
| ListChannels | 0x50dae0 | missing | 1 |
| GetChannelList | 0x4fe650 | built | 1 |
| SetChannelPassword | 0x4fe720 | missing | 3 |
| SetChannelOwner | 0x4fe810 | missing | 2 |
| DisplayChannelOwner | 0x4fe830 | missing | 1 |
| GetChannelName | 0x4fe850 | built | 7 |
| ChannelModerator | 0x4fe950 | missing | 2 |
| ChannelUnmoderator | 0x4fe970 | missing | 2 |
| ChannelMute | 0x4fe990 | missing | 1 |
| ChannelUnmute | 0x4fe9b0 | missing | 1 |
| ChannelInvite | 0x4fe9d0 | missing | 3 |
| ChannelKick | 0x4fe9f0 | missing | 2 |
| ChannelBan | 0x4fea10 | missing | 2 |
| ChannelUnban | 0x4fea30 | missing | 1 |
| ChannelToggleAnnouncements | 0x4fea50 | missing | 1 |
| ChannelSilenceVoice | 0x501140 | missing | 2 |
| ChannelSilenceAll | 0x501250 | missing |  |
| ChannelUnSilenceVoice | 0x5012f0 | missing | 2 |
| ChannelUnSilenceAll | 0x501400 | missing |  |
| ChangeChatColor | 0x4feaf0 | built | 6 |
| ResetChatColors | 0x4fed10 | built |  |
| GetChatTypeIndex | 0x4feee0 | built | 1 |
| GetChatWindowInfo | 0x4fbd90 | built | 1 |
| GetChatWindowSavedPosition | 0x4fbf60 | built | 1 |
| GetChatWindowSavedDimensions | 0x4fc020 | built | 1 |
| GetChatWindowMessages | 0x4fc0c0 | built | 1 |
| GetChatWindowChannels | 0x4feff0 | built | 1 |
| AddChatWindowMessages | 0x4fc170 | built | 1 |
| RemoveChatWindowMessages | 0x4fc250 | built | 2 |
| AddChatWindowChannel | 0x501db0 | built | 1 |
| RemoveChatWindowChannel | 0x4ff0d0 | built | 2 |
| SetChatWindowName | 0x4fc330 | built | 1 |
| SetChatWindowSize | 0x4fc3d0 | built | 1 |
| SetChatWindowColor | 0x4fc470 | built | 3 |
| SetChatWindowAlpha | 0x4fc5b0 | built | 1 |
| SetChatWindowLocked | 0x4fc660 | built | 2 |
| SetChatWindowDocked | 0x4fc760 | built | 2 |
| SetChatWindowUninteractable | 0x4fc6e0 | built | 1 |
| SetChatWindowShown | 0x4fc810 | built | 3 |
| SetChatWindowSavedPosition | 0x4fc890 | built | 1 |
| SetChatWindowSavedDimensions | 0x4fc9a0 | built | 1 |
| EnumerateServerChannels | 0x4ff200 | missing |  |
| RequestRaidInfo | 0x500be0 | traced | 3 |
| GetNumSavedInstances | 0x4fca50 | traced | 5 |
| GetSavedInstanceInfo | 0x4ff2c0 | traced | 2 |
| SetSavedInstanceExtend | 0x50dc10 | traced | 1 |
| ResetChatWindows | 0x501f00 | built | 1 |
| CanComplainChat | 0x500c80 | missing | 1 |
| ComplainChat | 0x50ed00 | missing | 1 |
| GetNumDisplayChannels | 0x504e10 | stub | 2 |
| GetChannelDisplayInfo | 0x4ff580 | stub | 6 |
| GetSelectedDisplayChannel | 0x4ffa10 | stub | 7 |
| SetSelectedDisplayChannel | 0x504e50 | missing | 1 |
| GetChannelRosterInfo | 0x504f30 | missing | 2 |
| GetNumChannelMembers | 0x505190 | missing | 1 |
| SetActiveVoiceChannel | 0x500ae0 | missing | 1 |
| GetActiveVoiceChannel | 0x4fbd40 | stub | 1 |
| CollapseChannelHeader | 0x5052e0 | missing | 1 |
| ExpandChannelHeader | 0x505360 | missing | 1 |
| ChannelVoiceOn | 0x4fea70 | missing |  |
| ChannelVoiceOff | 0x4fea90 | missing |  |
| DisplayChannelVoiceOn | 0x4feab0 | missing |  |
| DisplayChannelVoiceOff | 0x4fead0 | missing |  |
| IsDisplayChannelOwner | 0x4ffa70 | missing | 5 |
| IsDisplayChannelModerator | 0x4ffae0 | missing | 3 |
| IsVoiceChatEnabled | 0x4fcbf0 | stub | 18 |
| IsVoiceChatAllowed | 0x4fcc60 | stub |  |
| IsVoiceChatAllowedByServer | 0x4fccb0 | stub | 3 |
| IsSilenced | 0x4ffb50 | missing | 2 |
| GetMuteStatus | 0x4fcdf0 | traced | 3 |
| UnitIsSilenced | 0x4fccf0 | missing | 7 |
| SetChannelWatch | 0x4ffc30 | missing |  |
| ClearChannelWatch | 0x4ffc50 | missing |  |
| DeclineInvite | 0x4ffcc0 | missing | 1 |
| SetChatColorNameByClass | 0x4fedc0 | missing | 2 |

## 0xac80b0: globals, 310

traced 63, built 88, stub 12, missing 147, unchecked 0

| Name | Wow.exe | Status | Uses |
| --- | --- | --- | --- |
| FrameXML_Debug | 0x50f830 | missing |  |
| GetBuildInfo | 0x50f890 | built | 1 |
| ReloadUI | 0x5222e0 | traced | 4 |
| RegisterForSave | 0x52b470 | stub | 1 |
| RegisterForSavePerCharacter | 0x52b4e0 | stub |  |
| SetLayoutMode | 0x50f8f0 | missing |  |
| IsModifierKeyDown | 0x514430 | built | 1 |
| IsLeftShiftKeyDown | 0x5144c0 | built |  |
| IsRightShiftKeyDown | 0x514520 | built |  |
| IsShiftKeyDown | 0x514580 | built | 21 |
| IsLeftControlKeyDown | 0x514610 | built |  |
| IsRightControlKeyDown | 0x514670 | built |  |
| IsControlKeyDown | 0x5146d0 | built | 6 |
| IsLeftAltKeyDown | 0x514760 | built |  |
| IsRightAltKeyDown | 0x5147c0 | built |  |
| IsAltKeyDown | 0x514820 | built | 6 |
| IsMouseButtonDown | 0x5148b0 | traced | 2 |
| GetMouseButtonName | 0x514ba0 | missing |  |
| GetMouseButtonClicked | 0x50f950 | missing |  |
| SetConsoleKey | 0x50f990 | missing |  |
| Screenshot | 0x5150e0 | built | 16 |
| GetFramerate | 0x510470 | traced | 2 |
| TogglePerformanceDisplay | 0x8e5250 | missing |  |
| TogglePerformancePause | 0x8e5250 | missing |  |
| TogglePerformanceValues | 0x8e5250 | missing |  |
| ResetPerformanceValues | 0x8e5250 | missing |  |
| GetDebugStats | 0x8e5250 | missing | 1 |
| IsDebugBuild | 0x50fe80 | missing |  |
| RegisterCVar | 0x50ff30 | built |  |
| GetCVarInfo | 0x50ff50 | missing |  |
| SetCVar | 0x514c10 | built | 3 |
| GetCVar | 0x510040 | built | 6 |
| GetCVarBool | 0x5100c0 | built | 1 |
| GetCVarDefault | 0x510150 | built | 13 |
| GetCVarMin | 0x514d40 | built | 1 |
| GetCVarMax | 0x514e30 | built | 1 |
| GetCVarAbsoluteMin | 0x514f60 | missing |  |
| GetCVarAbsoluteMax | 0x515010 | missing |  |
| GetWaterDetail | 0x608560 | missing |  |
| SetWaterDetail | 0x5101d0 | missing |  |
| GetFarclip | 0x510200 | missing |  |
| SetFarclip | 0x510230 | missing |  |
| GetTexLodBias | 0x5102b0 | missing |  |
| SetTexLodBias | 0x5102e0 | missing |  |
| SetBaseMip | 0x510390 | missing |  |
| GetBaseMip | 0x510360 | missing |  |
| ToggleTris | 0x8e5250 | missing |  |
| TogglePortals | 0x8e5250 | missing |  |
| ToggleCollision | 0x8e5250 | missing |  |
| ToggleCollisionDisplay | 0x8e5250 | missing |  |
| TogglePlayerBounds | 0x8e5250 | missing |  |
| Stuck | 0x510410 | missing | 1 |
| Logout | 0x510430 | built | 2 |
| Quit | 0x510450 | built | 2 |
| SetCursor | 0x5104a0 | traced | 11 |
| ResetCursor | 0x510920 | traced | 28 |
| ClearCursor | 0x51a3b0 | built | 17 |
| CursorHasItem | 0x515100 | built | 14 |
| CursorHasSpell | 0x515140 | built |  |
| CursorHasMacro | 0x515180 | traced |  |
| CursorHasMoney | 0x5151c0 | missing |  |
| GetCursorInfo | 0x515200 | traced |  |
| EquipCursorItem | 0x51a3d0 | built |  |
| DeleteCursorItem | 0x522320 | missing | 3 |
| EquipPendingItem | 0x51a530 | traced | 2 |
| CancelPendingEquip | 0x51a5c0 | traced | 4 |
| TargetUnit | 0x525a30 | traced | 10 |
| TargetNearest | 0x525a90 | traced |  |
| TargetNearestEnemy | 0x525ad0 | built | 1 |
| TargetNearestEnemyPlayer | 0x525b10 | built | 1 |
| TargetNearestFriend | 0x525b50 | built | 1 |
| TargetNearestFriendPlayer | 0x525b90 | built | 1 |
| TargetNearestPartyMember | 0x525bd0 | built | 1 |
| TargetNearestRaidMember | 0x525c00 | traced | 1 |
| TargetDirectionEnemy | 0x525c30 | missing |  |
| TargetDirectionFriend | 0x525cd0 | missing |  |
| TargetDirectionFinished | 0x515560 | missing |  |
| TargetLastTarget | 0x525d70 | traced | 1 |
| TargetLastEnemy | 0x525df0 | traced | 1 |
| TargetLastFriend | 0x525e50 | traced | 1 |
| AttackTarget | 0x51a650 | built |  |
| AssistUnit | 0x525eb0 | traced | 3 |
| FocusUnit | 0x522480 | traced | 6 |
| FollowUnit | 0x5224c0 | missing | 2 |
| InteractUnit | 0x527f00 | traced |  |
| ClearTarget | 0x525fc0 | built | 3 |
| ClearFocus | 0x5225e0 | traced | 3 |
| AutoEquipCursorItem | 0x51a680 | built | 2 |
| ToggleSheath | 0x51a6b0 | built |  |
| GetZoneText | 0x515570 | built | 2 |
| GetRealZoneText | 0x5155a0 | built | 6 |
| GetSubZoneText | 0x5155d0 | built | 3 |
| GetMinimapZoneText | 0x515600 | built | 1 |
| InitiateTrade | 0x522600 | traced | 2 |
| CanInspect | 0x522710 | missing | 2 |
| NotifyInspect | 0x522870 | missing | 2 |
| InviteUnit | 0x51a6e0 | traced | 11 |
| UninviteUnit | 0x51a7a0 | traced | 5 |
| RequestTimePlayed | 0x515880 | missing | 1 |
| RepopMe | 0x51aa90 | built | 3 |
| AcceptResurrect | 0x51aac0 | built | 3 |
| DeclineResurrect | 0x51aaf0 | built | 3 |
| ResurrectGetOfferer | 0x515950 | built |  |
| ResurrectHasSickness | 0x5159c0 | stub | 1 |
| ResurrectHasTimer | 0x515a00 | built | 1 |
| BeginTrade | 0x5109d0 | traced | 1 |
| CancelTrade | 0x5109e0 | traced | 1 |
| AcceptGroup | 0x51ab20 | traced | 1 |
| DeclineGroup | 0x51aba0 | traced | 2 |
| AcceptGuild | 0x51abd0 | missing | 1 |
| DeclineGuild | 0x51ac00 | missing | 1 |
| AcceptArenaTeam | 0x51ac30 | missing | 1 |
| DeclineArenaTeam | 0x51ac60 | missing | 1 |
| CancelLogout | 0x51ac90 | built | 3 |
| ForceLogout | 0x5109f0 | built |  |
| ForceQuit | 0x510a00 | built | 1 |
| GetCursorMoney | 0x515a50 | stub | 6 |
| DropCursorMoney | 0x522950 | built | 7 |
| PickupPlayerMoney | 0x522980 | missing | 2 |
| HasSoulstone | 0x51acd0 | built | 4 |
| UseSoulstone | 0x51add0 | built | 1 |
| HasKey | 0x51ae80 | built | 1 |
| GuildInvite | 0x522a20 | missing | 3 |
| GuildUninvite | 0x522af0 | missing | 2 |
| GuildPromote | 0x522bc0 | missing | 2 |
| GuildDemote | 0x522c90 | missing | 2 |
| GuildSetLeader | 0x522d60 | missing | 2 |
| GuildSetMOTD | 0x515a90 | missing | 3 |
| GuildLeave | 0x515b70 | missing | 2 |
| GuildDisband | 0x515be0 | missing | 1 |
| GuildInfo | 0x515c50 | missing | 1 |
| ArenaTeamInviteByName | 0x515cc0 | missing | 3 |
| ArenaTeamLeave | 0x515dd0 | missing | 2 |
| ArenaTeamUninviteByName | 0x515eb0 | missing | 2 |
| ArenaTeamSetLeaderByName | 0x515ff0 | missing | 2 |
| ArenaTeamDisband | 0x516130 | missing | 1 |
| GetScreenWidth | 0x51aef0 | built | 18 |
| GetScreenHeight | 0x51af50 | built | 12 |
| GetDamageBonusStat | 0x51afb0 | missing |  |
| GetReleaseTimeRemaining | 0x516210 | built | 3 |
| GetCorpseRecoveryDelay | 0x516280 | built | 3 |
| GetInstanceBootTimeRemaining | 0x5162e0 | traced | 1 |
| GetInstanceLockTimeRemaining | 0x516340 | traced | 2 |
| GetInstanceLockTimeRemainingEncounter | 0x516410 | missing | 1 |
| GetSummonConfirmTimeLeft | 0x5164b0 | traced | 1 |
| GetSummonConfirmSummoner | 0x516510 | traced | 2 |
| GetSummonConfirmAreaName | 0x516580 | traced | 2 |
| ConfirmSummon | 0x51b050 | traced | 1 |
| CancelSummon | 0x51b110 | traced | 1 |
| GetCursorPosition | 0x510a10 | built | 8 |
| GetNetStats | 0x510ac0 | built | 2 |
| SitStandOrDescendStart | 0x51b1d0 | built |  |
| StopCinematic | 0x524980 | missing | 1 |
| RunScript | 0x510b30 | built | 1 |
| CheckInteractDistance | 0x51b240 | traced | 1 |
| RandomRoll | 0x516610 | traced | 3 |
| OpeningCinematic | 0x5166f0 | missing |  |
| InCinematic | 0x516760 | stub | 1 |
| IsWindowsClient | 0x4dce40 | built | 1 |
| IsMacClient | 0x510b90 | built | 7 |
| IsLinuxClient | 0x510b90 | built |  |
| AcceptXPLoss | 0x51b6a0 | built | 4 |
| CheckSpiritHealerDist | 0x51b6e0 | built | 4 |
| CheckTalentMasterDist | 0x51b740 | missing | 1 |
| CheckBinderDist | 0x51b7a0 | missing | 1 |
| RetrieveCorpse | 0x51b800 | built | 1 |
| BindEnchant | 0x522f70 | missing | 1 |
| ReplaceEnchant | 0x5167a0 | missing | 1 |
| ReplaceTradeEnchant | 0x510b80 | missing | 1 |
| NotWhileDeadError | 0x522f90 | missing | 3 |
| GetRestState | 0x51b8b0 | built | 3 |
| GetXPExhaustion | 0x51b960 | built | 2 |
| GetTimeToWellRested | 0x510b90 | missing | 2 |
| GMRequestPlayerInfo | 0x510bb0 | missing |  |
| GetCoinIcon | 0x510bd0 | missing | 1 |
| GetCoinText | 0x510c60 | missing | 1 |
| GetCoinTextureString | 0x510d00 | missing |  |
| IsSubZonePVPPOI | 0x5167e0 | missing | 1 |
| GetZonePVPInfo | 0x51ba50 | stub | 3 |
| TogglePVP | 0x516840 | missing | 1 |
| SetPVP | 0x5168b0 | missing | 2 |
| GetPVPDesired | 0x51bca0 | missing | 2 |
| GetPVPTimer | 0x51bd00 | built | 2 |
| IsPVPTimerRunning | 0x51bd60 | stub | 2 |
| ConfirmBindOnUse | 0x510db0 | missing | 1 |
| SetPortraitToTexture | 0x516970 | traced | 7 |
| GetLocale | 0x4dbfd0 | built | 2 |
| GetGMTicketCategories | 0x516aa0 | missing |  |
| DropItemOnUnit | 0x51bdd0 | missing | 1 |
| RestartGx | 0x4dd400 | missing | 1 |
| RestoreVideoResolutionDefaults | 0x510dc0 | missing | 1 |
| RestoreVideoEffectsDefaults | 0x510dd0 | missing | 1 |
| RestoreVideoStereoDefaults | 0x4dd420 | missing | 1 |
| GetBindLocation | 0x516b20 | missing |  |
| ConfirmTalentWipe | 0x51bf50 | missing | 1 |
| ConfirmBinder | 0x51bf90 | missing | 1 |
| ShowingHelm | 0x51bfd0 | traced | 3 |
| ShowingCloak | 0x51c040 | traced | 3 |
| ShowHelm | 0x51c0b0 | traced | 1 |
| ShowCloak | 0x51c100 | traced | 1 |
| SetEuropeanNumbers | 0x510de0 | built | 1 |
| GetAreaSpiritHealerTime | 0x516b90 | missing | 1 |
| AcceptAreaSpiritHeal | 0x5262d0 | missing | 1 |
| CancelAreaSpiritHeal | 0x522fa0 | missing | 1 |
| GetMouseFocus | 0x516bf0 | built | 2 |
| GetRealmName | 0x510e00 | traced | 1 |
| GetItemQualityColor | 0x510e20 | built | 4 |
| GetItemInfo | 0x516c60 | built | 16 |
| GetItemGem | 0x51c150 | missing |  |
| GetExtendedItemInfo | 0x8e5250 | missing |  |
| GetItemIcon | 0x517020 | built |  |
| GetItemFamily | 0x510f20 | missing |  |
| GetItemCount | 0x51c2e0 | traced |  |
| GetItemSpell | 0x517100 | traced | 5 |
| GetItemCooldown | 0x510fc0 | built |  |
| PickupItem | 0x522fb0 | missing | 1 |
| IsCurrentItem | 0x5110d0 | missing |  |
| IsUsableItem | 0x51c450 | missing |  |
| IsHelpfulItem | 0x5171f0 | missing |  |
| IsHarmfulItem | 0x5172e0 | missing |  |
| IsConsumableItem | 0x5173e0 | missing |  |
| IsEquippableItem | 0x511150 | missing | 2 |
| IsEquippedItem | 0x51c690 | missing | 2 |
| IsEquippedItemType | 0x51c740 | missing |  |
| IsDressableItem | 0x517530 | missing | 1 |
| ItemHasRange | 0x51c870 | missing |  |
| IsItemInRange | 0x51c9c0 | missing |  |
| GetNumAddOns | 0x511200 | traced | 5 |
| GetAddOnInfo | 0x511240 | traced | 5 |
| GetAddOnMetadata | 0x511430 | traced |  |
| UpdateAddOnMemoryUsage | 0x511510 | missing | 1 |
| GetAddOnMemoryUsage | 0x511530 | missing | 1 |
| GetScriptCPUUsage | 0x511610 | missing |  |
| UpdateAddOnCPUUsage | 0x511640 | missing |  |
| GetAddOnCPUUsage | 0x511660 | missing |  |
| GetFunctionCPUUsage | 0x511720 | missing |  |
| GetFrameCPUUsage | 0x517890 | missing |  |
| GetEventCPUUsage | 0x5117c0 | missing |  |
| ResetCPUUsage | 0x511830 | missing |  |
| GetAddOnDependencies | 0x5179b0 | traced | 1 |
| EnableAddOn | 0x511840 | traced | 1 |
| EnableAllAddOns | 0x511900 | traced | 1 |
| DisableAddOn | 0x511940 | traced | 2 |
| DisableAllAddOns | 0x511a00 | traced | 2 |
| ResetDisabledAddOns | 0x511a40 | missing |  |
| IsAddOnLoadOnDemand | 0x511a60 | traced |  |
| IsAddOnLoaded | 0x511b30 | traced | 8 |
| LoadAddOn | 0x528920 | traced | 2 |
| PartialPlayTime | 0x51cb30 | stub | 4 |
| NoPlayTime | 0x51cba0 | stub | 4 |
| GetBillingTimeRested | 0x511c40 | stub | 6 |
| CanShowResetInstances | 0x51a880 | missing |  |
| ResetInstances | 0x515630 | traced | 1 |
| IsInInstance | 0x5156a0 | built | 14 |
| GetInstanceDifficulty | 0x515750 | traced |  |
| GetInstanceInfo | 0x51a8c0 | traced | 4 |
| GetDungeonDifficulty | 0x515790 | traced | 2 |
| SetDungeonDifficulty | 0x526050 | traced | 1 |
| GetRaidDifficulty | 0x515810 | traced | 2 |
| SetRaidDifficulty | 0x5261a0 | traced | 1 |
| ReportBug | 0x510930 | missing |  |
| ReportSuggestion | 0x510980 | missing |  |
| GetMirrorTimerInfo | 0x51cc10 | built | 1 |
| GetMirrorTimerProgress | 0x517aa0 | missing | 1 |
| GetNumTitles | 0x5165e0 | built | 2 |
| GetCurrentTitle | 0x51b3b0 | built | 1 |
| SetCurrentTitle | 0x522e30 | built | 3 |
| IsTitleKnown | 0x51b410 | built | 2 |
| GetTitleName | 0x51b4e0 | built | 3 |
| UseItemByName | 0x51cd00 | built | 1 |
| EquipItemByName | 0x51cdb0 | missing | 4 |
| GetExistingLocales | 0x511c80 | built | 2 |
| InCombatLockdown | 0x511cc0 | missing |  |
| StartAttack | 0x523090 | built | 1 |
| StopAttack | 0x51d0b0 | built | 1 |
| SetTaxiBenchmarkMode | 0x517b50 | missing | 1 |
| GetTaxiBenchmarkMode | 0x51d100 | missing |  |
| Dismount | 0x51d170 | missing | 1 |
| VoicePushToTalkStart | 0x511d20 | missing |  |
| VoicePushToTalkStop | 0x511d20 | missing |  |
| SetUIVisibility | 0x517c20 | traced | 3 |
| IsReferAFriendLinked | 0x51d1b0 | stub | 3 |
| CanGrantLevel | 0x51d230 | missing | 1 |
| GrantLevel | 0x523160 | missing | 1 |
| CanSummonFriend | 0x51d2b0 | missing | 3 |
| SummonFriend | 0x523260 | missing | 2 |
| GetSummonFriendCooldown | 0x511d30 | built | 2 |
| GetTotemInfo | 0x51d330 | stub | 3 |
| GetTotemTimeLeft | 0x517c60 | missing | 1 |
| TargetTotem | 0x5262e0 | missing |  |
| DestroyTotem | 0x51d520 | missing | 1 |
| GetNumDeclensionSets | 0x511dd0 | missing |  |
| DeclineName | 0x511e80 | missing |  |
| AcceptLevelGrant | 0x523360 | missing | 1 |
| DeclineLevelGrant | 0x517d20 | missing | 2 |
| UploadSettings | 0x511f90 | missing |  |
| DownloadSettings | 0x511fa0 | missing |  |
| GetMovieResolution | 0x4dd610 | missing | 1 |
| GameMovieFinished | 0x51d590 | missing | 2 |
| IsDesaturateSupported | 0x511fb0 | missing |  |
| GetThreatStatusColor | 0x511fe0 | traced | 2 |
| IsThreatWarningEnabled | 0x517d30 | built | 1 |
| ConsoleAddMessage | 0x512090 | missing | 1 |
| GetItemUniqueness | 0x516ed0 | missing |  |
| EndRefund | 0x523370 | missing | 1 |
| EndBoundTradeable | 0x5233d0 | missing | 1 |
| CanMapChangeDifficulty | 0x517d70 | missing |  |
| GetExpansionLevel | 0x4ddc20 | built | 1 |
| GetAllowLowLevelRaid | 0x51d5a0 | missing |  |
| SetAllowLowLevelRaid | 0x51d600 | missing |  |

## 0xacc6d0: globals, 22

traced 16, built 1, stub 2, missing 3, unchecked 0

| Name | Wow.exe | Status | Uses |
| --- | --- | --- | --- |
| GetNumPartyMembers | 0x52c110 | traced | 47 |
| GetRealNumPartyMembers | 0x52c190 | traced | 4 |
| GetPartyMember | 0x52c1d0 | traced | 5 |
| GetPartyLeaderIndex | 0x52c270 | traced | 1 |
| IsPartyLeader | 0x52ccd0 | traced | 18 |
| IsRealPartyLeader | 0x52cd30 | missing |  |
| LeaveParty | 0x52d990 | traced | 1 |
| GetLootMethod | 0x52cd90 | traced | 14 |
| SetLootMethod | 0x52dc20 | traced | 11 |
| GetLootThreshold | 0x52c2a0 | traced | 1 |
| SetLootThreshold | 0x52de60 | traced | 7 |
| SetPartyAssignment | 0x52e1b0 | traced | 6 |
| ClearPartyAssignment | 0x52e400 | built | 8 |
| GetPartyAssignment | 0x52cf60 | traced | 7 |
| SilenceMember | 0x52d9c0 | missing |  |
| UnSilenceMember | 0x52daf0 | missing |  |
| SetOptOutOfLoot | 0x52cf00 | traced | 2 |
| GetOptOutOfLoot | 0x52c2d0 | traced | 3 |
| CanChangePlayerDifficulty | 0x52d000 | traced | 2 |
| ChangePlayerDifficulty | 0x52e420 | traced |  |
| IsPartyLFG | 0x52c310 | stub | 3 |
| HasLFGRestrictions | 0x52c350 | stub | 17 |

## 0xacc790: globals, 9

traced 0, built 0, stub 0, missing 9, unchecked 0

| Name | Wow.exe | Status | Uses |
| --- | --- | --- | --- |
| GetBarberShopStyleInfo | 0x52e850 | missing | 6 |
| SetNextBarberShopStyle | 0x52fdd0 | missing | 2 |
| GetBarberShopTotalCost | 0x52ed60 | missing | 1 |
| ApplyBarberShopStyle | 0x52eef0 | missing | 1 |
| CancelBarberShop | 0x52ed80 | missing | 1 |
| GetHairCustomization | 0x52e9b0 | missing | 1 |
| GetFacialHairCustomization | 0x52e9d0 | missing |  |
| BarberShopReset | 0x52f900 | missing | 1 |
| CanAlterSkin | 0x52e4f0 | missing | 1 |

## 0xacc868: globals, 8

traced 0, built 0, stub 1, missing 7, unchecked 0

| Name | Wow.exe | Status | Uses |
| --- | --- | --- | --- |
| CanResetTutorials | 0x530700 | missing | 1 |
| FlagTutorial | 0x530750 | missing | 1 |
| IsTutorialFlagged | 0x5307a0 | missing | 1 |
| TriggerTutorial | 0x5308d0 | stub | 6 |
| ClearTutorials | 0x530820 | missing |  |
| ResetTutorials | 0x530830 | missing | 1 |
| GetNextCompleatedTutorial | 0x5301d0 | missing | 2 |
| GetPrevCompleatedTutorial | 0x530240 | missing | 2 |

## 0xaccae8: globals, 57

traced 0, built 1, stub 8, missing 48, unchecked 0

| Name | Wow.exe | Status | Uses |
| --- | --- | --- | --- |
| BNGetInfo | 0x5343f0 | stub | 2 |
| BNGetNumFriends | 0x534590 | built | 4 |
| BNGetFriendInfo | 0x539bf0 | missing | 6 |
| BNGetFriendInfoByID | 0x539cc0 | missing | 12 |
| BNGetNumFriendToons | 0x5349f0 | missing | 1 |
| BNGetFriendToonInfo | 0x539d70 | missing | 1 |
| BNGetToonInfo | 0x539f90 | missing | 4 |
| BNRemoveFriend | 0x534ed0 | missing | 1 |
| BNSetFriendNote | 0x534f80 | missing | 2 |
| BNSetSelectedFriend | 0x537510 | missing | 1 |
| BNGetSelectedFriend | 0x537600 | missing | 1 |
| BNGetNumFriendInvites | 0x535080 | stub | 4 |
| BNGetFriendInviteInfo | 0x535180 | missing | 5 |
| BNSendFriendInvite | 0x535380 | missing | 1 |
| BNSendFriendInviteByID | 0x535490 | missing | 1 |
| BNAcceptFriendInvite | 0x5355c0 | missing | 1 |
| BNDeclineFriendInvite | 0x535660 | missing | 2 |
| BNReportFriendInvite | 0x535700 | missing |  |
| BNSetAFK | 0x5357a0 | missing | 1 |
| BNSetDND | 0x535860 | missing | 1 |
| BNSetCustomMessage | 0x535920 | missing | 2 |
| BNGetCustomMessageTable | 0x535aa0 | missing | 3 |
| BNSetFocus | 0x535c60 | missing |  |
| BNSendWhisper | 0x53a030 | missing | 1 |
| BNCreateConversation | 0x535ce0 | missing | 1 |
| BNInviteToConversation | 0x535eb0 | missing | 2 |
| BNLeaveConversation | 0x536030 | missing | 3 |
| BNSendConversationMessage | 0x536110 | missing | 1 |
| BNGetNumConversationMembers | 0x536220 | missing | 3 |
| BNGetConversationMemberInfo | 0x53a150 | missing | 2 |
| BNGetConversationInfo | 0x536330 | missing | 7 |
| BNListConversation | 0x53a300 | missing | 2 |
| BNGetNumBlocked | 0x536400 | stub | 1 |
| BNGetBlockedInfo | 0x53a540 | missing | 2 |
| BNIsBlocked | 0x5364e0 | missing |  |
| BNSetBlocked | 0x5365b0 | missing | 3 |
| BNSetSelectedBlock | 0x5366a0 | missing | 1 |
| BNGetSelectedBlock | 0x536790 | missing | 2 |
| BNGetNumBlockedToons | 0x536890 | stub | 1 |
| BNGetBlockedToonInfo | 0x536970 | missing | 2 |
| BNIsToonBlocked | 0x536a90 | missing | 1 |
| BNSetToonBlocked | 0x536b60 | missing | 3 |
| BNSetSelectedToonBlock | 0x536c50 | missing | 1 |
| BNGetSelectedToonBlock | 0x536d40 | missing | 2 |
| BNReportPlayer | 0x536e40 | missing | 1 |
| BNConnected | 0x530ec0 | stub | 2 |
| BNFeaturesEnabledAndConnected | 0x537010 | stub | 7 |
| IsBNLogin | 0x530f20 | missing |  |
| BNFeaturesEnabled | 0x537070 | stub | 6 |
| BNRequestFOFInfo | 0x53a660 | missing | 1 |
| BNGetNumFOF | 0x5370d0 | missing | 1 |
| BNGetFOFInfo | 0x537240 | missing | 1 |
| BNSetMatureLanguageFilter | 0x5376c0 | missing | 1 |
| BNGetMatureLanguageFilter | 0x5377c0 | missing | 1 |
| BNIsSelf | 0x5378a0 | missing | 2 |
| BNIsFriend | 0x537950 | missing | 1 |
| BNGetMaxPlayersInConversation | 0x537a00 | stub | 1 |

## 0xaccce0: globals, 45

traced 4, built 26, stub 4, missing 11, unchecked 0

| Name | Wow.exe | Status | Uses |
| --- | --- | --- | --- |
| GetNumSpellTabs | 0x53b5c0 | built | 1 |
| GetSpellTabInfo | 0x53be70 | built | 2 |
| GetSpellName | 0x5407f0 | built | 2 |
| GetSpellLink | 0x5408e0 | built | 6 |
| GetSpellInfo | 0x540a30 | built | 6 |
| GetSpellTexture | 0x540d70 | built | 1 |
| GetSpellCount | 0x540df0 | built |  |
| GetSpellCooldown | 0x540e80 | built | 2 |
| GetSpellAutocast | 0x541010 | built | 1 |
| ToggleSpellAutocast | 0x5410e0 | missing | 2 |
| EnableSpellAutocast | 0x541140 | missing | 1 |
| DisableSpellAutocast | 0x5411a0 | missing | 1 |
| PickupSpell | 0x541200 | traced | 3 |
| CastSpell | 0x541250 | built | 2 |
| IsSelectedSpell | 0x5412c0 | built | 1 |
| IsPassiveSpell | 0x541340 | built | 2 |
| IsAttackSpell | 0x541420 | built |  |
| IsCurrentSpell | 0x541500 | traced | 2 |
| IsAutoRepeatSpell | 0x5415d0 | built |  |
| IsUsableSpell | 0x541680 | built |  |
| IsHelpfulSpell | 0x541800 | missing |  |
| IsHarmfulSpell | 0x5418f0 | missing |  |
| IsConsumableSpell | 0x5419f0 | missing |  |
| SpellHasRange | 0x541af0 | built |  |
| IsSpellInRange | 0x541c60 | traced |  |
| UpdateSpells | 0x53dd10 | stub | 6 |
| HasPetSpells | 0x53dd30 | stub | 3 |
| GetNumShapeshiftForms | 0x53c0b0 | built | 10 |
| GetShapeshiftForm | 0x53de10 | built |  |
| CancelShapeshiftForm | 0x53de60 | traced | 1 |
| GetShapeshiftFormInfo | 0x53de90 | built | 1 |
| CastShapeshiftForm | 0x53c0f0 | built | 1 |
| GetShapeshiftFormCooldown | 0x53c180 | built | 1 |
| CastSpellByName | 0x540310 | built | 4 |
| CastSpellByID | 0x53e060 | built | 3 |
| GetNumCompanions | 0x53c2a0 | stub | 9 |
| GetCompanionInfo | 0x53e2c0 | stub | 11 |
| GetCompanionCooldown | 0x53e490 | missing | 1 |
| PickupCompanion | 0x53c310 | missing | 2 |
| CallCompanion | 0x53e5e0 | missing | 2 |
| DismissCompanion | 0x53e6b0 | missing | 2 |
| GetKnownSlotFromHighestRankSlot | 0x53b650 | built | 1 |
| IsSpellKnown | 0x53c3a0 | built | 2 |
| FindSpellBookSlotByID | 0x53b6c0 | built |  |
| SummonRandomCritter | 0x53e7e0 | missing |  |

## 0xaccf18: globals, 40

traced 0, built 25, stub 11, missing 4, unchecked 0

| Name | Wow.exe | Status | Uses |
| --- | --- | --- | --- |
| GetMapContinents | 0x544b20 | built | 1 |
| GetMapZones | 0x544b90 | built | 1 |
| SetMapZoom | 0x5469e0 | built | 9 |
| ZoomOut | 0x546a90 | built | 2 |
| SetDungeonMapLevel | 0x547b80 | built | 5 |
| GetNumDungeonMapLevels | 0x546290 | stub | 2 |
| DungeonUsesTerrainMap | 0x544c40 | stub | 2 |
| SetMapToCurrentZone | 0x547c10 | built | 7 |
| GetMapInfo | 0x544ca0 | built | 4 |
| GetCurrentMapContinent | 0x544d40 | built | 15 |
| GetCurrentMapAreaID | 0x544e10 | built | 2 |
| GetCurrentMapZone | 0x544e80 | built | 7 |
| GetCurrentMapDungeonLevel | 0x544fc0 | stub | 11 |
| SetMapByID | 0x546c50 | built | 2 |
| IsZoomOutAvailable | 0x545050 | stub | 1 |
| ProcessMapClick | 0x546e80 | built | 1 |
| UpdateMapHighlight | 0x545110 | built | 1 |
| GetPlayerMapPosition | 0x545880 | built | 7 |
| GetCorpseMapPosition | 0x545950 | built | 1 |
| GetDeathReleasePosition | 0x5459c0 | built | 1 |
| GetNumMapLandmarks | 0x543020 | stub | 3 |
| GetMapLandmarkInfo | 0x545a30 | built | 3 |
| GetNumMapOverlays | 0x543060 | built | 2 |
| GetMapOverlayInfo | 0x545c80 | built | 2 |
| CreateWorldMapArrowFrame | 0x545e60 | built | 1 |
| InitWorldMapPing | 0x545ff0 | stub | 1 |
| CreateMiniWorldMapArrowFrame | 0x545f20 | built | 1 |
| UpdateWorldMapArrowFrames | 0x545fe0 | stub | 2 |
| PositionWorldMapArrowFrame | 0x5430a0 | stub | 1 |
| PositionMiniWorldMapArrowFrame | 0x5432c0 | built | 1 |
| ShowWorldMapArrowFrame | 0x5434e0 | built | 2 |
| ShowMiniWorldMapArrowFrame | 0x543540 | built | 2 |
| ClickLandmark | 0x546ef0 | built | 1 |
| GetNumMapDebugObjects | 0x608560 | stub | 1 |
| GetMapDebugObjectInfo | 0x8e5250 | missing | 1 |
| TeleportToDebugObject | 0x8e5250 | missing | 1 |
| HasDebugZoneMap | 0x8e5250 | stub | 1 |
| GetDebugZoneMap | 0x8e5250 | missing | 1 |
| GetWintergraspWaitTime | 0x5435a0 | stub | 2 |
| CanQueueForWintergrasp | 0x543600 | missing | 1 |

## 0xacd178: globals, 51

traced 2, built 11, stub 5, missing 33, unchecked 0

| Name | Wow.exe | Status | Uses |
| --- | --- | --- | --- |
| GetNumBattlefields | 0x54baa0 | missing | 1 |
| GetBattlefieldInfo | 0x54d770 | traced | 5 |
| GetBattlefieldInstanceInfo | 0x54d8f0 | missing | 1 |
| IsBattlefieldArena | 0x54bae0 | traced | 2 |
| IsActiveBattlefieldArena | 0x549ad0 | stub | 8 |
| JoinBattlefield | 0x54d990 | missing | 6 |
| SetSelectedBattlefield | 0x54bb40 | missing | 2 |
| GetSelectedBattlefield | 0x54bbd0 | missing | 4 |
| AcceptBattlefieldPort | 0x54da10 | missing | 5 |
| GetBattlefieldStatus | 0x54bc30 | built | 6 |
| GetBattlefieldPortExpiration | 0x549b80 | missing | 2 |
| GetBattlefieldInstanceExpiration | 0x549c40 | missing | 1 |
| GetBattlefieldInstanceRunTime | 0x549cd0 | missing | 1 |
| GetBattlefieldEstimatedWaitTime | 0x549d30 | missing | 1 |
| GetBattlefieldTimeWaited | 0x549dd0 | missing | 1 |
| CloseBattlefield | 0x549b40 | missing | 6 |
| RequestBattlefieldScoreData | 0x54dca0 | built | 1 |
| GetNumBattlefieldScores | 0x549e80 | missing | 1 |
| GetBattlefieldScore | 0x54be90 | missing | 2 |
| GetBattlefieldWinner | 0x549ec0 | missing | 5 |
| SetBattlefieldScoreFaction | 0x54c120 | missing | 1 |
| LeaveBattlefield | 0x54c250 | built | 2 |
| GetNumBattlefieldStats | 0x549f20 | missing | 2 |
| GetBattlefieldStatInfo | 0x54c170 | missing | 1 |
| GetBattlefieldStatData | 0x549f60 | missing | 1 |
| RequestBattlefieldPositions | 0x54dcb0 | stub | 2 |
| GetNumBattlefieldPositions | 0x54a040 | built | 2 |
| GetBattlefieldPosition | 0x54c2e0 | built | 2 |
| GetNumBattlefieldFlagPositions | 0x54a0e0 | built | 2 |
| GetBattlefieldFlagPosition | 0x54dcc0 | built | 2 |
| GetNumBattlefieldVehicles | 0x54a140 | built | 3 |
| GetBattlefieldVehicleInfo | 0x54c4d0 | built | 2 |
| CanJoinBattlefieldAsGroup | 0x54c6e0 | missing | 3 |
| GetBattlefieldMapIconScale | 0x54c740 | built | 3 |
| GetBattlefieldTeamInfo | 0x54a180 | missing | 2 |
| GetBattlefieldArenaFaction | 0x54a280 | missing |  |
| SortBattlefieldScoreData | 0x54de00 | missing | 1 |
| HearthAndResurrectFromArea | 0x54c7a0 | missing |  |
| CanHearthAndResurrectFromArea | 0x54c810 | stub | 5 |
| GetNumBattlegroundTypes | 0x54c870 | stub | 2 |
| GetBattlegroundInfo | 0x54e010 | missing | 4 |
| RequestBattlegroundInstanceInfo | 0x54e6d0 | missing | 2 |
| GetNumArenaOpponents | 0x54a2c0 | stub | 2 |
| BattlefieldMgrEntryInviteResponse | 0x54e160 | missing | 4 |
| BattlefieldMgrQueueRequest | 0x54e1a0 | missing |  |
| BattlefieldMgrQueueInviteResponse | 0x54e1c0 | missing | 4 |
| BattlefieldMgrExitRequest | 0x54e200 | missing | 1 |
| GetWorldPVPQueueStatus | 0x54c8a0 | built | 3 |
| GetHolidayBGHonorCurrencyBonuses | 0x54a300 | missing | 1 |
| GetRandomBGHonorCurrencyBonuses | 0x54a370 | missing | 1 |
| SortBGList | 0x54c9f0 | missing | 1 |

## 0xacd320: globals, 15

traced 0, built 15, stub 0, missing 0, unchecked 0

| Name | Wow.exe | Status | Uses |
| --- | --- | --- | --- |
| GetScreenResolutions | 0x54f430 | built | 2 |
| GetCurrentResolution | 0x54f4a0 | built | 4 |
| SetScreenResolution | 0x54f570 | built | 1 |
| GetRefreshRates | 0x54f690 | built | 1 |
| SetupFullscreenScale | 0x54ed80 | built | 2 |
| GetMultisampleFormats | 0x54f820 | built | 1 |
| GetCurrentMultisampleFormat | 0x54f8b0 | built | 3 |
| SetMultisampleFormat | 0x54f980 | built | 1 |
| GetVideoCaps | 0x54ee60 | built | 6 |
| GetGamma | 0x54ea60 | built | 1 |
| SetGamma | 0x54ea90 | built | 3 |
| GetTerrainMip | 0x54eb10 | built | 1 |
| SetTerrainMip | 0x54eb40 | built | 1 |
| IsStereoVideoAvailable | 0x54ef90 | built | 1 |
| IsPlayerResolutionAvailable | 0x54ebc0 | built | 1 |

## 0xacd418: globals, 11

traced 0, built 0, stub 0, missing 11, unchecked 0

| Name | Wow.exe | Status | Uses |
| --- | --- | --- | --- |
| AccountMsg_LoadHeaders | 0x550910 | missing | 1 |
| AccountMsg_GetNumTotalMsgs | 0x54fde0 | missing |  |
| AccountMsg_GetNumUnreadMsgs | 0x550360 | missing | 1 |
| AccountMsg_GetNumUnreadUrgentMsgs | 0x5503e0 | missing |  |
| AccountMsg_GetIndexHighestPriorityUnreadMsg | 0x550430 | missing |  |
| AccountMsg_GetIndexNextUnreadMsg | 0x5504e0 | missing | 3 |
| AccountMsg_GetHeaderSubject | 0x54fe20 | missing | 2 |
| AccountMsg_GetHeaderPriority | 0x54fec0 | missing |  |
| AccountMsg_LoadBody | 0x54ff70 | missing | 3 |
| AccountMsg_GetBody | 0x550020 | missing |  |
| AccountMsg_SetMsgRead | 0x5505b0 | missing | 1 |

## 0xacd488: globals, 22

traced 0, built 0, stub 0, missing 22, unchecked 0

| Name | Wow.exe | Status | Uses |
| --- | --- | --- | --- |
| KBSetup_BeginLoading | 0x551720 | missing | 4 |
| KBSetup_IsLoaded | 0x551760 | missing | 1 |
| KBSetup_GetLanguageCount | 0x551790 | missing |  |
| KBSetup_GetLanguageData | 0x5517d0 | missing |  |
| KBSetup_GetCategoryCount | 0x5518c0 | missing | 1 |
| KBSetup_GetCategoryData | 0x551900 | missing | 1 |
| KBSetup_GetSubCategoryCount | 0x5523a0 | missing | 2 |
| KBSetup_GetSubCategoryData | 0x552440 | missing | 1 |
| KBSetup_GetArticleHeaderCount | 0x5519f0 | missing | 1 |
| KBSetup_GetArticleHeaderData | 0x551a30 | missing |  |
| KBSetup_GetTotalArticleCount | 0x551b40 | missing | 1 |
| KBQuery_BeginLoading | 0x552580 | missing | 1 |
| KBQuery_IsLoaded | 0x551b90 | missing |  |
| KBQuery_GetArticleHeaderCount | 0x551bc0 | missing | 2 |
| KBQuery_GetArticleHeaderData | 0x551c00 | missing |  |
| KBQuery_GetTotalArticleCount | 0x551d10 | missing | 2 |
| KBArticle_BeginLoading | 0x551d60 | missing | 1 |
| KBArticle_IsLoaded | 0x551da0 | missing |  |
| KBArticle_GetData | 0x551dd0 | missing | 1 |
| KBSystem_GetMOTD | 0x551fb0 | missing | 1 |
| KBSystem_GetServerStatus | 0x551fd0 | missing |  |
| KBSystem_GetServerNotice | 0x551ff0 | missing | 1 |

## 0xacd668: globals, 67

traced 3, built 2, stub 10, missing 52, unchecked 0

| Name | Wow.exe | Status | Uses |
| --- | --- | --- | --- |
| SetLFGDungeon | 0x559f50 | missing | 4 |
| ClearLFGDungeon | 0x559500 | missing |  |
| ClearAllLFGDungeons | 0x5595d0 | missing | 3 |
| GetLFGInfoLocal | 0x552e90 | missing |  |
| GetLFGInfoServer | 0x552f30 | stub | 2 |
| GetLFGQueuedList | 0x557520 | stub | 1 |
| SetLFGComment | 0x553f50 | traced | 3 |
| LFGTeleport | 0x556bc0 | missing | 2 |
| JoinLFG | 0x557660 | missing | 3 |
| LeaveLFG | 0x554160 | missing | 4 |
| RefreshLFGList | 0x55d280 | built | 4 |
| SearchLFGJoin | 0x559400 | missing | 1 |
| SearchLFGGetJoinedID | 0x5529a0 | missing | 2 |
| SearchLFGLeave | 0x5594e0 | missing | 2 |
| SearchLFGGetNumResults | 0x553ba0 | missing | 1 |
| SearchLFGGetResults | 0x555fd0 | missing | 3 |
| SearchLFGGetEncounterResults | 0x553c30 | missing | 1 |
| SearchLFGGetPartyResults | 0x556280 | missing | 1 |
| SearchLFGSort | 0x55d2b0 | missing | 1 |
| GetLFGTypes | 0x552dd0 | missing |  |
| GetLFGRoleUpdate | 0x554680 | stub | 3 |
| GetLFGRoleUpdateSlot | 0x554740 | missing | 2 |
| GetLFGRoleUpdateMember | 0x5548e0 | missing |  |
| GetLFGRoles | 0x552e10 | stub | 4 |
| SetLFGRoles | 0x553d60 | missing | 3 |
| CompleteLFGRoleCheck | 0x553e20 | missing | 2 |
| GetLFGProposal | 0x554370 | stub | 4 |
| GetLFGProposalMember | 0x553110 | missing | 1 |
| GetLFGProposalEncounter | 0x554440 | missing | 1 |
| AcceptProposal | 0x5545e0 | missing | 1 |
| RejectProposal | 0x554600 | missing | 1 |
| GetLFGBootProposal | 0x554bd0 | missing | 1 |
| SetLFGBootVote | 0x554a50 | missing | 2 |
| GetLFGQueueStats | 0x553f90 | stub | 1 |
| GetLastQueueStatusIndex | 0x559ff0 | missing |  |
| GetLFGDungeonInfo | 0x555590 | missing | 4 |
| GetLFGRandomDungeonInfo | 0x5555d0 | missing | 1 |
| IsLFGDungeonJoinable | 0x55a040 | missing | 2 |
| SetLFGHeaderCollapsed | 0x556ad0 | missing | 2 |
| SetLFGDungeonEnabled | 0x556b60 | missing | 2 |
| GetLFGCompletionReward | 0x557e40 | missing | 2 |
| GetLFGCompletionRewardItem | 0x557f70 | missing | 1 |
| IsInLFGDungeon | 0x555660 | missing | 2 |
| CanPartyLFGBackfill | 0x553170 | stub | 2 |
| GetPartyLFGBackfillInfo | 0x5556d0 | missing | 1 |
| PartyLFGStartBackfill | 0x55a0c0 | missing | 2 |
| GetLFGRandomCooldownExpiration | 0x558060 | stub | 1 |
| UnitHasLFGRandomCooldown | 0x555760 | traced | 1 |
| GetLFGDeserterExpiration | 0x5580e0 | stub | 1 |
| UnitHasLFGDeserter | 0x555840 | traced | 1 |
| GetAvailableRoles | 0x5548f0 | built | 1 |
| GetLFDChoiceOrder | 0x554be0 | missing | 1 |
| GetLFDChoiceInfo | 0x5551e0 | missing | 1 |
| GetLFDChoiceCollapseState | 0x5564d0 | missing | 1 |
| GetLFDChoiceEnabledState | 0x5567e0 | missing | 1 |
| GetLFDChoiceLockedState | 0x5576b0 | missing | 2 |
| GetLFDLockPlayerCount | 0x557890 | missing | 2 |
| GetLFDLockInfo | 0x557930 | missing | 2 |
| RequestLFDPlayerLockInfo | 0x5569d0 | missing | 3 |
| RequestLFDPartyLockInfo | 0x556a50 | missing | 3 |
| GetNumRandomDungeons | 0x5553b0 | missing | 1 |
| GetLFGDungeonRewards | 0x557aa0 | missing | 3 |
| GetLFGDungeonRewardInfo | 0x557be0 | missing | 2 |
| GetLFGDungeonRewardLink | 0x557d60 | missing | 1 |
| GetRandomDungeonBestChoice | 0x553120 | missing | 1 |
| GetLFRChoiceOrder | 0x554d20 | missing | 2 |
| IsListedInLFR | 0x5586d0 | stub | 1 |

## 0xacde38: globals, 26

traced 4, built 11, stub 0, missing 11, unchecked 0

| Name | Wow.exe | Status | Uses |
| --- | --- | --- | --- |
| GetNumBindings | 0x55dc00 | built | 1 |
| GetBinding | 0x55e8d0 | built | 1 |
| SetBinding | 0x563520 | built | 9 |
| SetBindingSpell | 0x5635e0 | missing |  |
| SetBindingItem | 0x563700 | missing |  |
| SetBindingMacro | 0x563820 | missing |  |
| SetBindingClick | 0x563940 | missing |  |
| SetOverrideBinding | 0x563a90 | missing | 2 |
| SetOverrideBindingSpell | 0x563b80 | missing | 1 |
| SetOverrideBindingItem | 0x563cb0 | missing | 1 |
| SetOverrideBindingMacro | 0x563de0 | missing | 1 |
| SetOverrideBindingClick | 0x563f10 | missing | 1 |
| ClearOverrideBindings | 0x560560 | missing | 1 |
| GetBindingKey | 0x55e9b0 | built | 15 |
| GetBindingAction | 0x562550 | built | 13 |
| GetBindingByKey | 0x5625f0 | built | 2 |
| RunBinding | 0x55fad0 | built | 16 |
| GetCurrentBindingSet | 0x55dc30 | traced | 7 |
| LoadBindings | 0x564070 | traced | 5 |
| SaveBindings | 0x5640c0 | traced | 5 |
| GetNumModifiedClickActions | 0x55dc60 | built |  |
| GetModifiedClickAction | 0x55ea70 | built |  |
| SetModifiedClick | 0x55fb90 | built | 3 |
| GetModifiedClick | 0x55fc20 | built | 4 |
| IsModifiedClick | 0x55fcc0 | traced | 89 |
| GetClickFrame | 0x564130 | missing | 1 |

## 0xace1f0: globals, 22

traced 14, built 6, stub 0, missing 2, unchecked 0

| Name | Wow.exe | Status | Uses |
| --- | --- | --- | --- |
| SecureCmdOptionParse | 0x564ae0 | built | 51 |
| RunMacro | 0x566e80 | traced | 1 |
| RunMacroText | 0x566400 | traced | 1 |
| StopMacro | 0x564b90 | traced | 1 |
| CreateMacro | 0x568160 | traced | 1 |
| GetNumMacros | 0x564bb0 | traced | 5 |
| GetMacroInfo | 0x566eb0 | traced | 2 |
| GetMacroBody | 0x566f40 | built |  |
| DeleteMacro | 0x566f70 | traced | 1 |
| EditMacro | 0x566fa0 | traced | 2 |
| SetMacroItem | 0x5670d0 | missing |  |
| GetMacroItem | 0x567200 | built |  |
| SetMacroSpell | 0x567320 | missing |  |
| GetMacroSpell | 0x567450 | built |  |
| GetNumMacroIcons | 0x566490 | built | 3 |
| GetNumMacroItemIcons | 0x5664e0 | built | 1 |
| GetMacroIconInfo | 0x564e90 | traced | 3 |
| GetMacroItemIconInfo | 0x564f60 | traced | 2 |
| PickupMacro | 0x5674f0 | traced | 3 |
| GetMacroIndexByName | 0x5666a0 | traced |  |
| GetRunningMacro | 0x564c10 | traced |  |
| GetRunningMacroButton | 0x564c70 | traced |  |

## 0xace370: globals, 35

traced 0, built 0, stub 0, missing 35, unchecked 0

| Name | Wow.exe | Status | Uses |
| --- | --- | --- | --- |
| CommentatorSetMode | 0x5690a0 | missing |  |
| CommentatorToggleMode | 0x569180 | missing |  |
| CommentatorGetMode | 0x569230 | missing |  |
| CommentatorSetMapAndInstanceIndex | 0x569e50 | missing |  |
| CommentatorSetPlayerIndex | 0x569fa0 | missing |  |
| CommentatorUpdatePlayerInfo | 0x5692a0 | missing |  |
| CommentatorUpdateMapInfo | 0x569340 | missing |  |
| CommentatorGetNumMaps | 0x568730 | missing |  |
| CommentatorGetMapInfo | 0x5693e0 | missing |  |
| CommentatorGetInstanceInfo | 0x569520 | missing |  |
| CommentatorEnterInstance | 0x5696e0 | missing |  |
| CommentatorExitInstance | 0x5697b0 | missing |  |
| CommentatorGetNumPlayers | 0x569820 | missing |  |
| CommentatorGetPlayerInfo | 0x569910 | missing |  |
| CommentatorFollowPlayer | 0x569b50 | missing |  |
| CommentatorLookatPlayer | 0x569cd0 | missing |  |
| CommentatorZoomIn | 0x568770 | missing |  |
| CommentatorZoomOut | 0x568810 | missing |  |
| CommentatorSetCamera | 0x56a0f0 | missing |  |
| CommentatorGetCamera | 0x56a2a0 | missing |  |
| CommentatorGetCurrentMapID | 0x56a380 | missing |  |
| CommentatorStartInstance | 0x56a410 | missing |  |
| CommentatorAddPlayer | 0x56a640 | missing |  |
| CommentatorRemovePlayer | 0x56a860 | missing |  |
| CommentatorSetBattlemaster | 0x56aa10 | missing |  |
| CommentatorSetMoveSpeed | 0x56aaf0 | missing |  |
| CommentatorSetCameraCollision | 0x56ab70 | missing |  |
| CommentatorSetTargetHeightOffset | 0x56ac10 | missing |  |
| CommentatorSetSkirmishMatchmakingMode | 0x56ac90 | missing |  |
| CommentatorRequestSkirmishQueueData | 0x56ada0 | missing |  |
| CommentatorGetSkirmishQueueCount | 0x56af60 | missing |  |
| CommentatorGetSkirmishQueuePlayerInfo | 0x56afc0 | missing |  |
| CommentatorStartSkirmishMatch | 0x56b0b0 | missing |  |
| CommentatorRequestSkirmishMode | 0x56ae50 | missing |  |
| CommentatorGetSkirmishMode | 0x56af00 | missing |  |

## 0xace610: globals, 38

traced 0, built 0, stub 1, missing 37, unchecked 0

| Name | Wow.exe | Status | Uses |
| --- | --- | --- | --- |
| CloseMail | 0x571a40 | missing | 2 |
| ClearSendMail | 0x56d5c0 | missing |  |
| ClickSendMailItemButton | 0x570550 | missing | 2 |
| SetSendMailMoney | 0x5706c0 | missing | 2 |
| GetSendMailMoney | 0x56d5d0 | missing | 1 |
| SetSendMailCOD | 0x56d610 | missing | 2 |
| GetSendMailCOD | 0x56d690 | missing | 1 |
| GetNumStationeries | 0x571ab0 | missing | 1 |
| GetStationeryInfo | 0x56df80 | missing | 1 |
| SelectStationery | 0x56e0e0 | missing | 1 |
| GetSelectedStationeryTexture | 0x56e170 | missing | 1 |
| GetNumPackages | 0x56e1e0 | missing |  |
| GetPackageInfo | 0x56e210 | missing |  |
| SelectPackage | 0x56e310 | missing |  |
| GetSendMailItem | 0x570750 | missing | 2 |
| GetSendMailItemLink | 0x56e3a0 | missing |  |
| GetSendMailPrice | 0x571b00 | stub | 3 |
| SendMail | 0x570910 | missing | 1 |
| CheckInbox | 0x56e440 | missing | 2 |
| GetInboxNumItems | 0x56d6d0 | missing | 1 |
| GetInboxHeaderInfo | 0x56e520 | missing | 4 |
| GetInboxText | 0x570bd0 | missing | 2 |
| GetInboxInvoiceInfo | 0x56e9b0 | missing | 2 |
| GetInboxItem | 0x570f10 | missing | 3 |
| GetInboxItemLink | 0x56eca0 | missing | 1 |
| TakeInboxMoney | 0x56edf0 | missing | 1 |
| TakeInboxItem | 0x5711c0 | missing | 2 |
| TakeInboxTextItem | 0x56eef0 | missing | 1 |
| ReturnInboxItem | 0x56f000 | missing | 1 |
| DeleteInboxItem | 0x56f140 | missing | 4 |
| InboxItemCanDelete | 0x56f280 | missing | 3 |
| HasNewMail | 0x56f350 | missing | 1 |
| ComplainInboxItem | 0x571350 | missing | 1 |
| CanComplainInboxItem | 0x5713c0 | missing | 1 |
| GetLatestThreeSenders | 0x56f3a0 | missing | 1 |
| SetSendMailShowing | 0x56d570 | missing | 3 |
| AutoLootMailItem | 0x571450 | missing | 2 |
| RespondMailLockSendItem | 0x56f410 | missing | 2 |

## 0xace790: globals, 20

traced 19, built 0, stub 0, missing 1, unchecked 0

| Name | Wow.exe | Status | Uses |
| --- | --- | --- | --- |
| GetNumRaidMembers | 0x572b40 | traced | 61 |
| GetRealNumRaidMembers | 0x572b80 | traced | 7 |
| GetRaidRosterInfo | 0x573690 | traced | 10 |
| SetRaidRosterSelection | 0x572bc0 | traced | 2 |
| GetRaidRosterSelection | 0x572c50 | traced |  |
| IsRaidLeader | 0x573a60 | traced | 10 |
| IsRealRaidLeader | 0x573ab0 | missing |  |
| IsRaidOfficer | 0x573b00 | traced | 14 |
| SetRaidSubgroup | 0x573b50 | traced | 1 |
| SwapRaidSubgroup | 0x573c90 | traced | 1 |
| ConvertToRaid | 0x574a00 | traced | 3 |
| PromoteToLeader | 0x573e10 | traced | 3 |
| PromoteToAssistant | 0x573ef0 | traced | 1 |
| DemoteAssistant | 0x573fd0 | traced | 1 |
| SetRaidTarget | 0x574ab0 | traced | 2 |
| GetRaidTargetIndex | 0x572ab0 | traced | 5 |
| DoReadyCheck | 0x5740b0 | traced | 2 |
| ConfirmReadyCheck | 0x5740c0 | traced | 2 |
| GetReadyCheckTimeLeft | 0x572c80 | traced |  |
| GetReadyCheckStatus | 0x574180 | traced | 4 |

## 0xaceb7c: globals, 5

traced 0, built 1, stub 0, missing 4, unchecked 0

| Name | Wow.exe | Status | Uses |
| --- | --- | --- | --- |
| BankButtonIDToInvSlotID | 0x57b940 | missing | 1 |
| GetNumBankSlots | 0x57bab0 | built | 5 |
| GetBankSlotCost | 0x57bb30 | missing | 1 |
| PurchaseSlot | 0x57bbc0 | missing | 1 |
| CloseBankFrame | 0x57b9c0 | missing | 2 |

## 0xacebb8: Minimap methods, 19

traced 0, built 14, stub 0, missing 5, unchecked 0

| Name | Wow.exe | Status | Uses |
| --- | --- | --- | --- |
| SetMaskTexture | 0x583860 | built |  |
| SetIconTexture | 0x583ce0 | built |  |
| SetBlipTexture | 0x583e00 | built |  |
| SetClassBlipTexture | 0x583f60 | missing |  |
| SetPOIArrowTexture | 0x583980 | built |  |
| SetStaticPOIArrowTexture | 0x583aa0 | built |  |
| SetCorpsePOIArrowTexture | 0x583bc0 | built |  |
| SetPlayerTexture | 0x57e100 | built |  |
| SetPlayerTextureHeight | 0x57e1c0 | built | 1 |
| SetPlayerTextureWidth | 0x57e280 | built | 1 |
| GetZoomLevels | 0x57bf50 | built | 2 |
| GetZoom | 0x57bf90 | built | 5 |
| SetZoom | 0x57bfd0 | built | 2 |
| PingLocation | 0x57ed70 | built | 1 |
| GetPingPosition | 0x57efe0 | built |  |
| GetNumTrackingTypes | 0x57f170 | missing |  |
| GetTrackingInfo | 0x57f1b0 | missing |  |
| SetTracking | 0x57f380 | missing | 1 |
| GetTrackingTexture | 0x57f4f0 | missing |  |

## 0xaced00: globals, 21

traced 0, built 21, stub 0, missing 0, unchecked 0

| Name | Wow.exe | Status | Uses |
| --- | --- | --- | --- |
| CloseMerchant | 0x5846d0 | built | 2 |
| GetMerchantNumItems | 0x5841d0 | built | 1 |
| GetMerchantItemInfo | 0x584e10 | built | 1 |
| GetMerchantItemCostInfo | 0x5846e0 | built | 2 |
| GetMerchantItemCostItem | 0x584820 | built | 2 |
| GetBuybackItemInfo | 0x585070 | built | 2 |
| GetBuybackItemLink | 0x5852c0 | built | 1 |
| GetMerchantItemLink | 0x584200 | built | 4 |
| GetMerchantItemMaxStack | 0x5842d0 | built | 1 |
| PickupMerchantItem | 0x5853a0 | built | 3 |
| BuyMerchantItem | 0x5854c0 | built | 7 |
| BuybackItem | 0x5855c0 | built | 2 |
| CanMerchantRepair | 0x5849f0 | built | 1 |
| ShowMerchantSellCursor | 0x5856d0 | built | 2 |
| ShowBuybackSellCursor | 0x585890 | built | 1 |
| ShowRepairCursor | 0x584a60 | built | 1 |
| HideRepairCursor | 0x584390 | built | 1 |
| InRepairMode | 0x5843b0 | built | 4 |
| GetRepairAllCost | 0x585990 | built | 6 |
| RepairAllItems | 0x585c90 | built | 4 |
| GetNumBuybackItems | 0x5843f0 | built | 5 |

## 0xacedb0: globals, 14

traced 14, built 0, stub 0, missing 0, unchecked 0

| Name | Wow.exe | Status | Uses |
| --- | --- | --- | --- |
| CloseTrade | 0x587940 | traced | 2 |
| ClickTradeButton | 0x5879d0 | traced | 5 |
| ClickTargetTradeButton | 0x586c80 | traced | 1 |
| GetTradeTargetItemInfo | 0x587c60 | traced | 1 |
| GetTradeTargetItemLink | 0x5865f0 | traced | 1 |
| GetTradePlayerItemInfo | 0x587eb0 | traced | 1 |
| GetTradePlayerItemLink | 0x586d00 | traced | 1 |
| AcceptTrade | 0x5866e0 | traced | 1 |
| CancelTradeAccept | 0x586730 | traced | 1 |
| GetPlayerTradeMoney | 0x586780 | traced | 4 |
| GetTargetTradeMoney | 0x5867d0 | traced | 1 |
| PickupTradeMoney | 0x586810 | traced | 1 |
| AddTradeMoney | 0x586d90 | traced | 2 |
| SetTradeMoney | 0x586870 | traced | 1 |

## 0xacee28: globals, 17

traced 7, built 9, stub 0, missing 1, unchecked 0

| Name | Wow.exe | Status | Uses |
| --- | --- | --- | --- |
| SetLootPortrait | 0x588f00 | missing |  |
| GetNumLootItems | 0x588540 | built | 1 |
| GetLootSlotInfo | 0x588570 | built | 2 |
| GetLootSlotLink | 0x5886d0 | built | 1 |
| LootSlotIsItem | 0x588750 | built | 2 |
| LootSlotIsCoin | 0x588810 | built | 1 |
| LootSlot | 0x589520 | built | 1 |
| ConfirmLootSlot | 0x589590 | built | 1 |
| CloseLoot | 0x5888b0 | built | 2 |
| IsFishingLoot | 0x5888e0 | built | 1 |
| GetMasterLootCandidate | 0x588920 | traced | 3 |
| GiveMasterLoot | 0x589600 | traced | 2 |
| GetLootRollItemInfo | 0x5889d0 | traced | 3 |
| GetLootRollItemLink | 0x588c00 | traced | 1 |
| GetLootRollTimeLeft | 0x588cc0 | traced | 1 |
| RollOnLoot | 0x588d60 | traced | 2 |
| ConfirmLootRoll | 0x588dd0 | traced | 1 |

## 0xaceec0: globals, 9

traced 0, built 0, stub 0, missing 9, unchecked 0

| Name | Wow.exe | Status | Uses |
| --- | --- | --- | --- |
| ItemTextGetItem | 0x589c40 | missing | 1 |
| ItemTextGetCreator | 0x58a480 | missing | 1 |
| ItemTextGetMaterial | 0x589c90 | missing | 2 |
| ItemTextGetPage | 0x589b50 | missing | 1 |
| ItemTextGetText | 0x589b90 | missing |  |
| ItemTextHasNextPage | 0x589d70 | missing | 1 |
| ItemTextPrevPage | 0x58a110 | missing | 1 |
| ItemTextNextPage | 0x58a150 | missing | 1 |
| CloseItemText | 0x58a400 | missing | 3 |

## 0xacef78: globals, 59

traced 0, built 53, stub 0, missing 6, unchecked 0

| Name | Wow.exe | Status | Uses |
| --- | --- | --- | --- |
| GetGossipText | 0x58a900 | built | 1 |
| GetNumGossipOptions | 0x58a920 | built | 1 |
| GetNumGossipAvailableQuests | 0x58a960 | built | 1 |
| GetNumGossipActiveQuests | 0x58a9a0 | built | 1 |
| GetGossipOptions | 0x58a9e0 | built | 2 |
| GetGossipAvailableQuests | 0x58b3a0 | built | 1 |
| GetGossipActiveQuests | 0x58b490 | built | 1 |
| SelectGossipOption | 0x58b590 | built | 5 |
| SelectGossipAvailableQuest | 0x58b600 | built | 1 |
| SelectGossipActiveQuest | 0x58b670 | built | 1 |
| CloseGossip | 0x58aa40 | built | 11 |
| ForceGossip | 0x58ab50 | built | 1 |
| CloseQuest | 0x58d350 | built | 2 |
| GetTitleText | 0x58bd10 | built | 2 |
| GetGreetingText | 0x58bd30 | built | 1 |
| GetQuestText | 0x58bd50 | built | 1 |
| GetObjectiveText | 0x58bd70 | built | 1 |
| GetProgressText | 0x58bd90 | built | 1 |
| GetRewardText | 0x58bdb0 | built | 1 |
| GetNumAvailableQuests | 0x58bdd0 | built | 1 |
| GetNumActiveQuests | 0x58be00 | built | 1 |
| GetAvailableTitle | 0x58be30 | built | 2 |
| GetActiveTitle | 0x58bed0 | built | 1 |
| GetAvailableLevel | 0x58bf70 | built |  |
| GetActiveLevel | 0x58c010 | built |  |
| IsAvailableQuestTrivial | 0x58d370 | missing |  |
| IsActiveQuestTrivial | 0x58d420 | built | 1 |
| SelectAvailableQuest | 0x58d4d0 | built | 1 |
| SelectActiveQuest | 0x58d540 | built | 1 |
| AcceptQuest | 0x58d5b0 | built | 2 |
| DeclineQuest | 0x58d5c0 | built | 5 |
| IsQuestCompletable | 0x58d5d0 | built | 1 |
| CompleteQuest | 0x58d610 | built | 1 |
| GetQuestReward | 0x58d620 | built | 2 |
| GetRewardMoney | 0x58c0b0 | built | 1 |
| GetRewardXP | 0x58c0e0 | built | 1 |
| GetRewardHonor | 0x58c110 | built | 1 |
| GetRewardSpell | 0x58d670 | built | 2 |
| GetQuestMoneyToGet | 0x58c160 | built | 5 |
| GetNumQuestRewards | 0x58c190 | built | 1 |
| GetNumQuestChoices | 0x58c1f0 | built | 2 |
| GetNumQuestItems | 0x58c250 | built | 1 |
| GetQuestItemInfo | 0x58d980 | built | 3 |
| GetQuestItemLink | 0x58c2b0 | built | 2 |
| GetQuestSpellLink | 0x58dab0 | missing | 2 |
| QuestChooseRewardError | 0x58c3a0 | missing | 1 |
| ConfirmAcceptQuest | 0x58c910 | missing | 2 |
| GetQuestBackgroundMaterial | 0x58c990 | built | 1 |
| GetSuggestedGroupNum | 0x58c3b0 | built | 1 |
| QuestFlagsPVP | 0x58c3e0 | built | 1 |
| QuestGetAutoAccept | 0x58c430 | built | 1 |
| GetDailyQuestsCompleted | 0x58db30 | built | 1 |
| GetMaxDailyQuests | 0x58c470 | built | 2 |
| GetRewardTitle | 0x58d810 | built | 1 |
| GetRewardTalents | 0x58c140 | built | 1 |
| GetRewardArenaPoints | 0x58c4a0 | built | 1 |
| GetAvailableQuestInfo | 0x58dbc0 | built | 1 |
| QuestIsDaily | 0x58c4d0 | missing |  |
| QuestIsWeekly | 0x58c510 | missing |  |

## 0xacf180: globals, 14

traced 0, built 0, stub 0, missing 14, unchecked 0

| Name | Wow.exe | Status | Uses |
| --- | --- | --- | --- |
| SetFillTexture | 0x58fe50 | missing |  |
| SetFillAlpha | 0x58e660 | missing |  |
| SetBorderTexture | 0x58fea0 | missing |  |
| SetBorderAlpha | 0x58e6f0 | missing |  |
| SetBorderScalar | 0x58e780 | missing |  |
| DrawQuestBlob | 0x5905f0 | missing |  |
| EnableSmoothing | 0x58e800 | missing |  |
| EnableMerging | 0x58e850 | missing |  |
| SetMergeThreshold | 0x58e8a0 | missing |  |
| SetNumSplinePoints | 0x58e920 | missing |  |
| UpdateQuestPOI | 0x58e990 | missing |  |
| UpdateMouseOverTooltip | 0x58e9c0 | missing |  |
| GetTooltipIndex | 0x58ea50 | missing |  |
| GetNumTooltips | 0x58eac0 | missing |  |

## 0xacf258: globals, 14

traced 0, built 0, stub 0, missing 14, unchecked 0

| Name | Wow.exe | Status | Uses |
| --- | --- | --- | --- |
| SetTaxiMap | 0x590d10 | missing | 1 |
| NumTaxiNodes | 0x590710 | missing | 2 |
| TaxiNodeName | 0x590d60 | missing | 1 |
| TaxiNodePosition | 0x590e00 | missing | 1 |
| TaxiNodeCost | 0x5915e0 | missing | 1 |
| TakeTaxiNode | 0x591680 | missing | 1 |
| CloseTaxiMap | 0x590ec0 | missing | 2 |
| TaxiNodeGetType | 0x590ed0 | missing | 2 |
| TaxiNodeSetCurrent | 0x591e60 | missing | 1 |
| TaxiGetSrcX | 0x590f40 | missing | 2 |
| TaxiGetSrcY | 0x590fe0 | missing | 2 |
| TaxiGetDestX | 0x591080 | missing | 2 |
| TaxiGetDestY | 0x591120 | missing | 2 |
| GetNumRoutes | 0x5911c0 | missing | 2 |

## 0xacf3e8: globals, 28

traced 0, built 22, stub 0, missing 6, unchecked 0

| Name | Wow.exe | Status | Uses |
| --- | --- | --- | --- |
| OpenTrainer | 0x595040 | missing |  |
| CloseTrainer | 0x594370 | built | 2 |
| GetNumTrainerServices | 0x593d10 | built | 3 |
| GetTrainerServiceInfo | 0x595090 | built | 4 |
| SelectTrainerService | 0x5943a0 | built | 1 |
| IsTradeskillTrainer | 0x593d50 | built | 2 |
| GetTrainerSelectionIndex | 0x594430 | built | 5 |
| GetTrainerGreetingText | 0x593d90 | built | 1 |
| GetTrainerServiceIcon | 0x595150 | built | 1 |
| GetTrainerServiceSkillLine | 0x5952f0 | built | 2 |
| GetTrainerServiceCost | 0x594480 | built | 2 |
| GetTrainerServiceLevelReq | 0x594530 | built | 1 |
| GetTrainerServiceSkillReq | 0x595470 | built | 1 |
| GetTrainerServiceNumAbilityReq | 0x5945b0 | built | 1 |
| GetTrainerServiceAbilityReq | 0x5955e0 | built | 1 |
| GetTrainerServiceStepReq | 0x5957d0 | built | 1 |
| GetTrainerServiceDescription | 0x5959d0 | built | 1 |
| IsTrainerServiceSkillStep | 0x595b60 | missing |  |
| GetTrainerServiceStepIncrease | 0x595c40 | missing |  |
| BuyTrainerService | 0x595e60 | built | 2 |
| SetTrainerServiceTypeFilter | 0x595ec0 | built | 2 |
| SetTrainerSkillLineFilter | 0x596010 | missing |  |
| GetTrainerServiceTypeFilter | 0x593e10 | built | 3 |
| GetTrainerSkillLineFilter | 0x593eb0 | missing |  |
| GetTrainerSkillLines | 0x594650 | missing |  |
| CollapseTrainerSkillLine | 0x596150 | built | 2 |
| ExpandTrainerSkillLine | 0x5961f0 | built | 2 |
| GetTrainerServiceItemLink | 0x596290 | built | 1 |

## 0xacf514: PlayerModel methods, 4

traced 0, built 3, stub 0, missing 1, unchecked 0

| Name | Wow.exe | Status | Uses |
| --- | --- | --- | --- |
| SetUnit | 0x5978e0 | built | 8 |
| SetCreature | 0x597960 | missing | 1 |
| RefreshUnit | 0x597b00 | built | 6 |
| SetRotation | 0x597a10 | built | 18 |

## 0xacf550: DressUpModel methods, 3

traced 0, built 0, stub 0, missing 3, unchecked 0

| Name | Wow.exe | Status | Uses |
| --- | --- | --- | --- |
| Undress | 0x597e90 | missing |  |
| Dress | 0x597ed0 | missing | 2 |
| TryOn | 0x598830 | missing | 2 |

## 0xacf588: TabardModel methods, 10

traced 0, built 0, stub 0, missing 10, unchecked 0

| Name | Wow.exe | Status | Uses |
| --- | --- | --- | --- |
| InitializeTabardColors | 0x5997c0 | missing | 1 |
| Save | 0x5994c0 | missing | 1 |
| CycleVariation | 0x599500 | missing | 2 |
| GetUpperBackgroundFileName | 0x5991d0 | missing |  |
| GetLowerBackgroundFileName | 0x599240 | missing |  |
| GetUpperEmblemFileName | 0x5992b0 | missing |  |
| GetLowerEmblemFileName | 0x599320 | missing |  |
| GetUpperEmblemTexture | 0x599890 | missing | 2 |
| GetLowerEmblemTexture | 0x599b20 | missing | 2 |
| CanSaveTabardNow | 0x598fa0 | missing | 1 |

## 0xacf5fc: globals, 5

traced 0, built 1, stub 0, missing 4, unchecked 0

| Name | Wow.exe | Status | Uses |
| --- | --- | --- | --- |
| CloseGuildRegistrar | 0x599f00 | missing | 2 |
| GetGuildCharterCost | 0x599f40 | missing | 1 |
| BuyGuildCharter | 0x59a130 | missing | 2 |
| TurnInGuildCharter | 0x59a1c0 | built | 1 |
| GetTabardInfo | 0x59a1f0 | missing | 1 |

## 0xacf638: globals, 30

traced 0, built 0, stub 0, missing 30, unchecked 0

| Name | Wow.exe | Status | Uses |
| --- | --- | --- | --- |
| CloseAuctionHouse | 0x59f750 | missing | 2 |
| GetAuctionHouseDepositRate | 0x59bc90 | missing |  |
| CalculateAuctionDeposit | 0x59d270 | missing | 2 |
| ClickAuctionSellItemButton | 0x59d410 | missing | 1 |
| GetAuctionSellItemInfo | 0x59f760 | missing | 4 |
| StartAuction | 0x59f990 | missing | 1 |
| QueryAuctionItems | 0x59bcf0 | missing | 1 |
| GetOwnerAuctionItems | 0x59d4f0 | missing | 3 |
| GetBidderAuctionItems | 0x59d540 | missing | 3 |
| GetNumAuctionItems | 0x59c1a0 | missing | 3 |
| GetAuctionItemInfo | 0x59d5e0 | missing | 3 |
| GetAuctionItemLink | 0x59c2d0 | missing | 9 |
| GetAuctionItemTimeLeft | 0x59fd60 | missing | 3 |
| PlaceAuctionBid | 0x59da40 | missing | 3 |
| GetAuctionItemClasses | 0x59c420 | missing | 1 |
| GetAuctionItemSubClasses | 0x59c480 | missing | 1 |
| GetAuctionInvTypes | 0x59c590 | missing | 1 |
| CanSendAuctionQuery | 0x59c740 | missing | 1 |
| SortAuctionItems | 0x59dd00 | missing |  |
| SetSelectedAuctionItem | 0x59c830 | missing | 3 |
| GetSelectedAuctionItem | 0x59c920 | missing | 22 |
| IsAuctionSortReversed | 0x59ab90 | missing |  |
| CancelAuction | 0x59ddf0 | missing | 1 |
| CanCancelAuction | 0x59c9f0 | missing | 1 |
| GetAuctionSort | 0x59ad40 | missing | 2 |
| SortAuctionClearSort | 0x59ae70 | missing | 1 |
| SortAuctionSetSort | 0x59af10 | missing | 2 |
| SortAuctionApplySort | 0x59cab0 | missing | 1 |
| CancelSell | 0x59b040 | missing | 1 |
| SetAuctionsTabShowing | 0x59b0b0 | missing | 4 |

## 0xacf768: globals, 14

traced 0, built 1, stub 8, missing 5, unchecked 0

| Name | Wow.exe | Status | Uses |
| --- | --- | --- | --- |
| ClosePetStables | 0x5a1950 | missing | 2 |
| StablePet | 0x5a19c0 | missing |  |
| UnstablePet | 0x5a1ac0 | missing |  |
| BuyStableSlot | 0x5a1bd0 | missing | 1 |
| GetNumStablePets | 0x5a0f60 | stub | 1 |
| GetNumStableSlots | 0x5a0fa0 | stub | 3 |
| GetStablePetInfo | 0x5a1330 | stub | 6 |
| GetNextStableSlotCost | 0x5a14d0 | stub | 3 |
| ClickStablePet | 0x5a1ca0 | stub | 4 |
| PickupStablePet | 0x5a0fe0 | missing | 1 |
| GetSelectedStablePet | 0x5a1060 | built | 1 |
| SetPetStablePaperdoll | 0x5a1530 | stub | 4 |
| GetStablePetFoodTypes | 0x5a16a0 | stub | 3 |
| IsAtStableMaster | 0x5a1090 | stub | 1 |

## 0xacf7f0: globals, 8

traced 0, built 0, stub 0, missing 8, unchecked 0

| Name | Wow.exe | Status | Uses |
| --- | --- | --- | --- |
| ClosePetitionVendor | 0x5a24f0 | missing | 4 |
| GetNumPetitionItems | 0x5a1f70 | missing |  |
| GetPetitionItemInfo | 0x5a1fb0 | missing | 2 |
| BuyPetition | 0x5a2530 | missing | 2 |
| ClickPetitionButton | 0x5a2200 | missing |  |
| TurnInPetition | 0x5a2600 | missing |  |
| TurnInArenaPetition | 0x5a26d0 | missing | 1 |
| HasFilledPetition | 0x5a2820 | missing | 1 |

## 0xacf838: globals, 13

traced 0, built 0, stub 3, missing 10, unchecked 0

| Name | Wow.exe | Status | Uses |
| --- | --- | --- | --- |
| GetArenaTeam | 0x5a3860 | stub | 17 |
| GetNumArenaTeamMembers | 0x5a2930 | missing | 1 |
| GetArenaTeamRosterInfo | 0x5a2fc0 | missing | 3 |
| GetArenaTeamGdfInfo | 0x5a3260 | missing |  |
| SetArenaTeamRosterSelection | 0x5a3370 | missing | 1 |
| GetArenaTeamRosterSelection | 0x5a3410 | missing | 1 |
| SortArenaTeamRoster | 0x5a3490 | missing | 1 |
| SetArenaTeamRosterShowOffline | 0x5a35e0 | missing |  |
| GetArenaTeamRosterShowOffline | 0x5a2a00 | missing |  |
| CloseArenaTeamRoster | 0x8e5250 | missing | 1 |
| ArenaTeamRoster | 0x5a3cf0 | missing | 4 |
| GetCurrentArenaSeason | 0x5a2a40 | stub | 5 |
| GetPreviousArenaSeason | 0x5a2a70 | stub | 1 |

## 0xacf8d0: globals, 29

traced 0, built 2, stub 0, missing 27, unchecked 0

| Name | Wow.exe | Status | Uses |
| --- | --- | --- | --- |
| QueryGuildBankTab | 0x5a5ce0 | missing | 4 |
| SetCurrentGuildBankTab | 0x5a43c0 | missing | 2 |
| GetCurrentGuildBankTab | 0x5a4410 | missing | 29 |
| GetGuildBankItemInfo | 0x5a6000 | missing | 2 |
| SetGuildBankTabInfo | 0x5a6a00 | missing | 1 |
| GetGuildBankItemLink | 0x5a4d30 | missing | 1 |
| PickupGuildBankItem | 0x5a6200 | missing | 3 |
| AutoStoreGuildBankItem | 0x5a63f0 | missing | 1 |
| SplitGuildBankItem | 0x5a6600 | missing | 1 |
| GetNumGuildBankTabs | 0x5a44d0 | missing | 7 |
| GetGuildBankTabInfo | 0x5a67f0 | missing | 9 |
| GetGuildBankTabCost | 0x5a6b20 | missing | 2 |
| BuyGuildBankTab | 0x5a5d30 | missing | 1 |
| DepositGuildBankMoney | 0x5a5e20 | missing | 3 |
| WithdrawGuildBankMoney | 0x5a5ef0 | missing | 3 |
| CanWithdrawGuildBankMoney | 0x5a5f60 | missing | 3 |
| PickupGuildBankMoney | 0x5a4330 | missing | 1 |
| GetGuildBankMoney | 0x5a4440 | built | 5 |
| GetGuildBankWithdrawMoney | 0x5a44a0 | built | 2 |
| CloseGuildBankFrame | 0x5a4500 | missing | 2 |
| GetGuildTabardFileNames | 0x5a6ba0 | missing | 1 |
| QueryGuildBankLog | 0x5a6d50 | missing | 4 |
| GetNumGuildBankTransactions | 0x5a4520 | missing | 2 |
| GetGuildBankTransaction | 0x5a6dc0 | missing | 1 |
| GetNumGuildBankMoneyTransactions | 0x5a45b0 | missing | 2 |
| GetGuildBankMoneyTransaction | 0x5a4e50 | missing | 1 |
| QueryGuildBankText | 0x5a7110 | missing | 3 |
| GetGuildBankText | 0x5a45e0 | missing | 1 |
| SetGuildBankText | 0x5a7180 | missing | 1 |

## 0xacf9e0: globals, 28

traced 17, built 6, stub 3, missing 2, unchecked 0

| Name | Wow.exe | Status | Uses |
| --- | --- | --- | --- |
| GetActionInfo | 0x5a8f10 | traced | 2 |
| GetActionTexture | 0x5a9b30 | built | 1 |
| GetActionCount | 0x5a7d10 | traced | 1 |
| GetActionCooldown | 0x5a91c0 | built | 1 |
| GetActionAutocast | 0x5a9290 | missing |  |
| GetActionText | 0x5a7d90 | traced | 1 |
| HasAction | 0x5a8220 | built | 2 |
| UseAction | 0x5ac000 | traced | 1 |
| PickupAction | 0x5ac090 | traced | 2 |
| PlaceAction | 0x5ab840 | traced | 1 |
| IsAttackAction | 0x5a9ba0 | built | 4 |
| IsCurrentAction | 0x5aad40 | traced | 2 |
| IsAutoRepeatAction | 0x5a9c10 | traced | 3 |
| IsUsableAction | 0x5a7e60 | built | 1 |
| IsConsumableAction | 0x5a9c80 | traced | 2 |
| IsStackableAction | 0x5a8720 | traced | 2 |
| IsEquippedAction | 0x5a8bc0 | traced | 1 |
| ActionHasRange | 0x5a9cf0 | built |  |
| IsActionInRange | 0x5a9d50 | traced | 1 |
| GetBonusBarOffset | 0x5a7f20 | traced | 9 |
| GetMultiCastBarOffset | 0x5b71e0 | stub | 1 |
| ChangeActionBarPage | 0x5a7f60 | traced | 8 |
| GetActionBarPage | 0x5a7fd0 | traced | 8 |
| GetActionBarToggles | 0x5a8790 | traced | 4 |
| SetActionBarToggles | 0x5a8290 | traced | 1 |
| IsPossessBarVisible | 0x5a8820 | stub | 2 |
| GetMultiCastTotemSpells | 0x5a8330 | stub | 2 |
| SetMultiCastSpell | 0x5ab8a0 | missing | 2 |

## 0xacfaf8: globals, 15

traced 0, built 0, stub 2, missing 13, unchecked 0

| Name | Wow.exe | Status | Uses |
| --- | --- | --- | --- |
| GetGMTicket | 0x5ad070 | stub | 7 |
| NewGMTicket | 0x5ad080 | missing | 1 |
| UpdateGMTicket | 0x5ad0f0 | missing | 1 |
| DeleteGMTicket | 0x5ad140 | missing | 1 |
| GMResponseNeedMoreHelp | 0x5ad150 | missing | 1 |
| GMResponseResolve | 0x5ad1b0 | missing | 1 |
| GetGMStatus | 0x5ad1c0 | missing | 2 |
| GMSurveyQuestion | 0x5ac750 | missing | 1 |
| GMSurveyNumAnswers | 0x5ac870 | missing |  |
| GMSurveyAnswer | 0x5ac7d0 | missing | 1 |
| GMSurveyAnswerSubmit | 0x5ac390 | missing | 1 |
| GMSurveyCommentSubmit | 0x5ac480 | missing | 1 |
| GMSurveySubmit | 0x5ad230 | missing | 1 |
| GMReportLag | 0x5ad020 | missing | 1 |
| RegisterStaticConstants | 0x5ac320 | stub | 1 |

## 0xacfb78: globals, 17

traced 0, built 0, stub 0, missing 17, unchecked 0

| Name | Wow.exe | Status | Uses |
| --- | --- | --- | --- |
| SaveEquipmentSet | 0x5af9c0 | missing | 2 |
| DeleteEquipmentSet | 0x5ae800 | missing | 1 |
| RenameEquipmentSet | 0x5af910 | missing |  |
| EquipmentManagerIgnoreSlotForSave | 0x5ad770 | missing | 2 |
| EquipmentManagerIsSlotIgnoredForSave | 0x5ad7c0 | missing |  |
| EquipmentManagerClearIgnoredSlotsForSave | 0x5ad820 | missing | 2 |
| EquipmentManagerUnignoreSlotForSave | 0x5ad830 | missing | 1 |
| GetEquipmentSetLocations | 0x5ae860 | missing |  |
| GetEquipmentSetItemIDs | 0x5aef90 | missing | 1 |
| GetNumEquipmentSets | 0x5af0d0 | missing | 2 |
| GetEquipmentSetInfo | 0x5af120 | missing | 1 |
| GetEquipmentSetInfoByName | 0x5af1d0 | missing | 1 |
| EquipmentSetContainsLockedItems | 0x5af320 | missing | 1 |
| PickupEquipmentSetByName | 0x5af250 | missing | 1 |
| PickupEquipmentSet | 0x5af2c0 | missing | 1 |
| UseEquipmentSet | 0x5af380 | missing | 1 |
| CanUseEquipmentSets | 0x5ad880 | missing | 1 |

## 0xacfc34: globals, 6

traced 0, built 1, stub 0, missing 5, unchecked 0

| Name | Wow.exe | Status | Uses |
| --- | --- | --- | --- |
| GetCurrencyListSize | 0x5afd10 | missing | 3 |
| GetCurrencyListInfo | 0x5b0680 | missing | 3 |
| ExpandCurrencyList | 0x5b0940 | missing | 2 |
| SetCurrencyUnused | 0x5b09b0 | missing | 2 |
| SetCurrencyBackpack | 0x5b0a20 | missing | 4 |
| GetBackpackCurrencyInfo | 0x5b0a90 | built | 1 |

## 0xacfc70: globals, 37

traced 0, built 0, stub 3, missing 34, unchecked 0

| Name | Wow.exe | Status | Uses |
| --- | --- | --- | --- |
| GetCategoryList | 0x5b1390 | missing |  |
| GetStatisticsCategoryList | 0x5b14b0 | missing |  |
| GetCategoryInfo | 0x5b15c0 | missing | 7 |
| GetCategoryNumAchievements | 0x5b38e0 | missing | 11 |
| GetComparisonCategoryNumAchievements | 0x5b3b30 | missing | 1 |
| GetAchievementInfo | 0x5b3fc0 | missing | 27 |
| GetAchievementNumRewards | 0x5b1970 | missing |  |
| GetAchievementReward | 0x5b1a00 | missing |  |
| GetAchievementNumCriteria | 0x5b5530 | missing | 6 |
| GetAchievementCriteriaInfo | 0x5b58b0 | missing | 5 |
| SetAchievementComparisonUnit | 0x5b1ab0 | missing | 1 |
| ClearAchievementComparisonUnit | 0x5b4760 | missing | 2 |
| GetAchievementComparisonInfo | 0x5b4770 | missing | 1 |
| GetPreviousAchievement | 0x5b1690 | missing | 12 |
| GetNextAchievement | 0x5b3ef0 | missing | 5 |
| GetAchievementCategory | 0x5b18e0 | missing | 3 |
| GetAchievementLink | 0x5b6110 | missing | 2 |
| GetNumCompletedAchievements | 0x5b3ca0 | missing | 2 |
| GetNumComparisonCompletedAchievements | 0x5b3dc0 | missing |  |
| GetLatestCompletedAchievements | 0x5b1c20 | missing | 1 |
| GetLatestUpdatedStats | 0x5b1c90 | missing |  |
| GetLatestCompletedComparisonAchievements | 0x5b1cf0 | missing |  |
| GetLatestUpdatedComparisonStats | 0x5b1d60 | missing |  |
| GetTotalAchievementPoints | 0x5b1dc0 | missing | 2 |
| GetAchievementInfoFromCriteria | 0x5b1720 | missing | 3 |
| GetStatistic | 0x5b5620 | missing | 2 |
| GetComparisonStatistic | 0x5b5e70 | missing | 1 |
| GetComparisonAchievementPoints | 0x5b1e40 | missing | 2 |
| CanShowAchievementUI | 0x5b0ce0 | missing | 2 |
| GetTrackedAchievements | 0x5b2040 | stub | 3 |
| AddTrackedAchievement | 0x5b4870 | missing | 1 |
| RemoveTrackedAchievement | 0x5b48d0 | missing | 2 |
| IsTrackedAchievement | 0x5b2090 | missing | 2 |
| GetNumTrackedAchievements | 0x5b2120 | stub | 1 |
| HasCompletedAnyAchievement | 0x5b1ec0 | stub | 2 |
| QueryQuestsCompleted | 0x5b1bb0 | missing |  |
| GetQuestsCompleted | 0x5b5290 | missing |  |

## 0xacff54: globals, 6

traced 0, built 0, stub 0, missing 6, unchecked 0

| Name | Wow.exe | Status | Uses |
| --- | --- | --- | --- |
| GetNumGlyphSockets | 0x5b71e0 | missing |  |
| GetGlyphSocketInfo | 0x5b7260 | missing | 2 |
| GlyphMatchesSocket | 0x5b7410 | missing | 4 |
| PlaceGlyphInSocket | 0x5b75a0 | missing | 2 |
| RemoveGlyphFromSocket | 0x5b7660 | missing | 1 |
| GetGlyphLink | 0x5b7740 | missing | 1 |

## 0xad0030: globals, 95

traced 11, built 22, stub 0, missing 62, unchecked 0

| Name | Wow.exe | Status | Uses |
| --- | --- | --- | --- |
| CalendarGetMonthNames | 0x5b80e0 | built |  |
| CalendarGetWeekdayNames | 0x5b8120 | built |  |
| CalendarGetDate | 0x5b8160 | traced |  |
| CalendarGetMinDate | 0x5b81f0 | built | 1 |
| CalendarGetMaxDate | 0x5b82a0 | built |  |
| CalendarGetMinHistoryDate | 0x5b8350 | missing |  |
| CalendarGetMaxCreateDate | 0x5b8410 | built | 3 |
| CalendarGetMonth | 0x5b99f0 | traced | 7 |
| CalendarGetAbsMonth | 0x5b9ac0 | built |  |
| CalendarSetMonth | 0x5bcc00 | built | 1 |
| CalendarSetAbsMonth | 0x5c43b0 | traced | 1 |
| CalendarGetNumDayEvents | 0x5b9bf0 | traced | 3 |
| CalendarGetDayEvent | 0x5c1070 | traced | 8 |
| CalendarGetDayEventSequenceInfo | 0x5b9ca0 | missing |  |
| CalendarGetFirstPendingInvite | 0x5b9e10 | missing | 1 |
| CalendarOpenEvent | 0x5b9eb0 | missing | 1 |
| CalendarGetEventIndex | 0x5b9f80 | missing | 5 |
| CalendarCloseEvent | 0x5b84a0 | built | 5 |
| CalendarGetEventInfo | 0x5bd8a0 | missing | 3 |
| CalendarGetHolidayInfo | 0x5c1480 | missing | 1 |
| CalendarGetRaidInfo | 0x5ba000 | missing | 1 |
| CalendarGetNumPendingInvites | 0x5bf830 | built | 1 |
| CalendarEventGetNumInvites | 0x5b84d0 | built | 5 |
| CalendarEventGetInvite | 0x5ba220 | traced | 6 |
| CalendarEventGetInviteResponseTime | 0x5ba420 | missing | 1 |
| CalendarAddEvent | 0x5bcc70 | traced | 1 |
| CalendarNewEvent | 0x5bcca0 | built | 1 |
| CalendarMassInviteGuild | 0x5bccb0 | missing | 1 |
| CalendarMassInviteArenaTeam | 0x5bce60 | missing | 1 |
| CalendarNewGuildAnnouncement | 0x5bcd80 | missing | 1 |
| CalendarNewGuildEvent | 0x5bcd90 | missing | 1 |
| CalendarDefaultGuildFilter | 0x5bcda0 | missing | 2 |
| CalendarUpdateEvent | 0x5bced0 | missing | 1 |
| CalendarRemoveEvent | 0x5ba5a0 | missing | 1 |
| CalendarEventSelectInvite | 0x5b8ae0 | missing | 2 |
| CalendarEventGetSelectedInvite | 0x5bbb00 | missing | 2 |
| CalendarContextSelectEvent | 0x5ba5b0 | missing | 1 |
| CalendarContextDeselectEvent | 0x5b8510 | missing |  |
| CalendarContextGetEventIndex | 0x5ba680 | missing | 1 |
| CalendarContextInviteIsPending | 0x5ba700 | missing |  |
| CalendarContextInviteModeratorStatus | 0x5ba7f0 | missing |  |
| CalendarContextInviteStatus | 0x5ba910 | missing |  |
| CalendarContextInviteType | 0x5baa20 | missing |  |
| CalendarContextInviteAvailable | 0x5bab50 | missing | 1 |
| CalendarContextInviteTentative | 0x5bcf30 | missing | 1 |
| CalendarContextInviteDecline | 0x5bad00 | missing | 1 |
| CalendarContextInviteRemove | 0x5bd040 | missing | 1 |
| CalendarContextEventSignUp | 0x5bd130 | missing | 1 |
| CalendarContextEventRemove | 0x5bd220 | missing | 1 |
| CalendarContextEventCopy | 0x5bd340 | missing | 1 |
| CalendarContextEventPaste | 0x5bd460 | missing | 1 |
| CalendarContextEventClipboard | 0x5b8540 | missing | 1 |
| CalendarContextEventCanComplain | 0x5bd4f0 | missing | 1 |
| CalendarContextEventComplain | 0x5bd600 | missing | 1 |
| CalendarContextEventCanEdit | 0x5baeb0 | missing | 1 |
| CalendarContextEventGetCalendarType | 0x5bafc0 | missing | 1 |
| CalendarEventInvite | 0x5bcf00 | built | 2 |
| CalendarEventRemoveInvite | 0x5bb0c0 | missing | 1 |
| CalendarEventAvailable | 0x5bd6e0 | missing | 1 |
| CalendarEventTentative | 0x5bd750 | missing | 1 |
| CalendarEventDecline | 0x5bd760 | missing | 1 |
| CalendarEventSignUp | 0x5bd7d0 | missing | 1 |
| CalendarEventSortInvites | 0x5b8570 | missing | 1 |
| CalendarEventGetInviteSortCriterion | 0x5b8690 | missing | 2 |
| CalendarEventGetStatusOptions | 0x5bb130 | missing | 2 |
| CalendarEventSetStatus | 0x5b8730 | missing | 1 |
| CalendarEventSetModerator | 0x5b87d0 | missing | 1 |
| CalendarEventClearModerator | 0x5b8840 | missing | 1 |
| CalendarEventCanModerate | 0x5b88e0 | missing |  |
| CalendarEventIsModerator | 0x5b88b0 | built |  |
| CalendarEventGetTypes | 0x5b8970 | missing | 3 |
| CalendarEventGetRepeatOptions | 0x5b89c0 | missing | 1 |
| CalendarEventSetTitle | 0x5bb210 | traced | 3 |
| CalendarEventSetDescription | 0x5bb280 | built | 2 |
| CalendarEventSetType | 0x5bb2f0 | built | 3 |
| CalendarEventSetRepeatOption | 0x5bb380 | built | 2 |
| CalendarEventSetSize | 0x5bb410 | built |  |
| CalendarEventSetDate | 0x5bb4a0 | traced | 1 |
| CalendarEventSetTime | 0x5bb5a0 | traced | 1 |
| CalendarEventSetLockoutDate | 0x5bb650 | missing |  |
| CalendarEventSetLockoutTime | 0x5bb750 | missing |  |
| CalendarEventSetTextureID | 0x5bb800 | missing | 1 |
| CalendarEventSetLocked | 0x5bb870 | missing | 1 |
| CalendarEventClearLocked | 0x5bb8b0 | missing | 1 |
| CalendarEventSetAutoApprove | 0x5bb8f0 | missing | 1 |
| CalendarEventClearAutoApprove | 0x5bb930 | missing | 1 |
| CalendarEventGetTextures | 0x5bb970 | missing | 1 |
| CalendarEventHasPendingInvite | 0x5bdd90 | missing | 1 |
| CalendarEventHaveSettingsChanged | 0x5b8a10 | built | 1 |
| CalendarEventCanEdit | 0x5b8a50 | built | 7 |
| CalendarEventGetCalendarType | 0x5b8aa0 | missing | 2 |
| CalendarCanSendInvite | 0x5b8b30 | built | 5 |
| CalendarCanAddEvent | 0x5b8ba0 | built | 1 |
| CalendarIsActionPending | 0x5b8c10 | built | 1 |
| OpenCalendar | 0x5bd7e0 | traced | 1 |

## 0xad0568: globals, 12

traced 0, built 0, stub 0, missing 12, unchecked 0

| Name | Wow.exe | Status | Uses |
| --- | --- | --- | --- |
| CloseSocketInfo | 0x5c49c0 | missing | 1 |
| GetSocketItemInfo | 0x5c49d0 | missing | 1 |
| GetNumSockets | 0x5c4af0 | missing | 1 |
| GetExistingSocketInfo | 0x5c5160 | missing | 3 |
| GetExistingSocketLink | 0x5c5340 | missing | 1 |
| GetNewSocketInfo | 0x5c4b60 | missing | 2 |
| GetNewSocketLink | 0x5c4d10 | missing | 1 |
| ClickSocketButton | 0x5c4dc0 | missing | 3 |
| AcceptSockets | 0x5c5460 | missing | 2 |
| GetSocketTypes | 0x5c4550 | missing | 1 |
| GetSocketItemRefundable | 0x5c5470 | missing | 1 |
| GetSocketItemBoundTradeable | 0x5c4ea0 | missing | 1 |

## 0xad05d0: globals, 3

traced 0, built 0, stub 0, missing 3, unchecked 0

| Name | Wow.exe | Status | Uses |
| --- | --- | --- | --- |
| GetMinigameType | 0x5c5500 | missing |  |
| MakeMinigameMove | 0x5c5550 | missing |  |
| GetMinigameState | 0x5c55f0 | missing |  |

## 0xad05f0: globals, 17

traced 0, built 2, stub 2, missing 13, unchecked 0

| Name | Wow.exe | Status | Uses |
| --- | --- | --- | --- |
| GetNumTalentTabs | 0x5c5cc0 | stub | 3 |
| GetTalentTabInfo | 0x5c6150 | missing | 4 |
| GetNumTalents | 0x5c5d40 | missing | 1 |
| GetTalentInfo | 0x5c7800 | missing | 1 |
| GetTalentLink | 0x5c7ce0 | missing | 2 |
| GetTalentPrereqs | 0x5c7ed0 | missing | 1 |
| LearnTalent | 0x5c80e0 | missing | 1 |
| GetUnspentTalentPoints | 0x5c6310 | stub | 2 |
| GetNumTalentGroups | 0x5c5df0 | built | 9 |
| GetActiveTalentGroup | 0x5c5810 | built | 15 |
| SetActiveTalentGroup | 0x5c5e70 | missing | 2 |
| GetPreviewTalentPointsSpent | 0x5c63b0 | missing |  |
| GetGroupPreviewTalentPointsSpent | 0x5c6420 | missing | 2 |
| AddPreviewTalentPoints | 0x5c9590 | missing | 2 |
| ResetPreviewTalentPoints | 0x5c7130 | missing |  |
| ResetGroupPreviewTalentPoints | 0x5c7200 | missing | 1 |
| LearnPreviewTalents | 0x5c6a10 | missing | 1 |

## 0xad0840: globals, 43

traced 0, built 4, stub 2, missing 37, unchecked 0

| Name | Wow.exe | Status | Uses |
| --- | --- | --- | --- |
| GetNumGuildMembers | 0x5ca130 | missing | 3 |
| GetGuildRosterMOTD | 0x5ca190 | built | 2 |
| GetGuildRosterInfo | 0x5cc9c0 | missing | 9 |
| GetGuildRosterLastOnline | 0x5cabb0 | missing | 1 |
| GuildRosterSetPublicNote | 0x5cad00 | missing | 2 |
| GuildRosterSetOfficerNote | 0x5cae20 | missing | 2 |
| SetGuildRosterSelection | 0x5caf40 | stub | 6 |
| GetGuildRosterSelection | 0x5cafd0 | stub | 13 |
| CanGuildPromote | 0x5cbcf0 | missing | 1 |
| CanGuildDemote | 0x5cbd80 | missing | 1 |
| CanGuildInvite | 0x5cbe10 | missing | 1 |
| CanGuildRemove | 0x5cbea0 | missing | 1 |
| CanEditMOTD | 0x5cbf30 | missing | 1 |
| CanEditPublicNote | 0x5cbfc0 | missing | 2 |
| CanEditOfficerNote | 0x5cc050 | missing | 2 |
| CanViewOfficerNote | 0x5cc0e0 | missing | 1 |
| CanEditGuildInfo | 0x5cc170 | missing | 3 |
| CanGuildBankRepair | 0x5cc200 | built | 4 |
| CanEditGuildTabInfo | 0x5cc290 | missing | 4 |
| CanEditGuildEvent | 0x5cc360 | missing | 6 |
| SortGuildRoster | 0x5cb000 | missing | 1 |
| SetGuildRosterShowOffline | 0x5ca1b0 | missing | 1 |
| GetGuildRosterShowOffline | 0x5ca1e0 | missing | 1 |
| GuildControlGetNumRanks | 0x5ca220 | missing | 7 |
| GuildControlGetRankName | 0x5ccc90 | missing | 12 |
| GuildControlSetRank | 0x5ca260 | missing | 5 |
| GuildControlGetRankFlags | 0x5cc3e0 | missing | 4 |
| GuildControlSetRankFlag | 0x5ca2b0 | missing | 3 |
| GuildControlSaveRank | 0x5cb170 | missing | 1 |
| GuildControlAddRank | 0x5cb330 | missing | 2 |
| GuildControlDelRank | 0x5cb3f0 | missing | 1 |
| SetGuildBankTabPermissions | 0x5cb470 | missing | 1 |
| GetGuildBankTabPermissions | 0x5cb560 | missing | 1 |
| SetGuildBankWithdrawLimit | 0x5cb6a0 | missing | 2 |
| GetGuildBankWithdrawLimit | 0x5cb700 | missing | 1 |
| SetGuildBankTabWithdraw | 0x5cb760 | missing | 1 |
| CloseGuildRoster | 0x8e5250 | missing |  |
| GuildRoster | 0x5cb810 | built | 9 |
| GetGuildInfoText | 0x5ca330 | missing | 1 |
| SetGuildInfoText | 0x5cb820 | missing | 1 |
| QueryGuildEventLog | 0x5cc470 | built | 1 |
| GetNumGuildEvents | 0x5ca350 | missing | 1 |
| GetGuildEventInfo | 0x5ccd90 | missing | 1 |

## 0xad09b8: globals, 13

traced 0, built 7, stub 1, missing 5, unchecked 0

| Name | Wow.exe | Status | Uses |
| --- | --- | --- | --- |
| GetNumSkillLines | 0x5cd1b0 | built | 1 |
| GetSkillLineInfo | 0x5cde20 | built | 3 |
| AbandonSkill | 0x5ce2c0 | missing | 1 |
| CollapseSkillHeader | 0x5ce3a0 | built | 1 |
| ExpandSkillHeader | 0x5ce400 | built | 1 |
| AddSkillUp | 0x5ce460 | missing | 1 |
| RemoveSkillUp | 0x5ce4d0 | missing | 1 |
| GetAdjustedSkillPoints | 0x5ce540 | stub | 2 |
| AcceptSkillUps | 0x5ce5d0 | missing | 1 |
| CancelSkillUps | 0x5cd820 | built | 2 |
| BuySkillTier | 0x5ce6f0 | missing | 1 |
| SetSelectedSkill | 0x5cd860 | built | 2 |
| GetSelectedSkill | 0x5cd8f0 | built | 3 |

## 0xad0a60: globals, 8

traced 0, built 2, stub 0, missing 6, unchecked 0

| Name | Wow.exe | Status | Uses |
| --- | --- | --- | --- |
| ClosePetition | 0x5cf020 | missing | 2 |
| GetPetitionInfo | 0x5cece0 | missing | 1 |
| GetNumPetitionNames | 0x5ceac0 | missing | 1 |
| GetPetitionNameInfo | 0x5cee30 | missing | 1 |
| CanSignPetition | 0x5cf040 | missing | 1 |
| SignPetition | 0x5cf140 | built | 1 |
| OfferPetition | 0x5cf220 | built | 1 |
| RenamePetition | 0x5cf450 | missing | 4 |

## 0xad0ac4: globals, 3

traced 0, built 0, stub 0, missing 3, unchecked 0

| Name | Wow.exe | Status | Uses |
| --- | --- | --- | --- |
| StartDuel | 0x5cf950 | missing | 2 |
| AcceptDuel | 0x5cfdb0 | missing | 1 |
| CancelDuel | 0x5cfdc0 | missing | 2 |

## 0xad0ae8: globals, 15

traced 0, built 0, stub 0, missing 15, unchecked 0

| Name | Wow.exe | Status | Uses |
| --- | --- | --- | --- |
| GetNumFactions | 0x5cff20 | missing | 1 |
| GetFactionInfo | 0x5d1150 | missing | 2 |
| GetFactionInfoByID | 0x5d11e0 | missing | 1 |
| GetWatchedFactionInfo | 0x5d1240 | missing | 1 |
| SetWatchedFactionIndex | 0x5d1420 | missing | 2 |
| FactionToggleAtWar | 0x5d1390 | missing | 1 |
| CollapseFactionHeader | 0x5d1f70 | missing | 1 |
| CollapseAllFactionHeaders | 0x5d1fc0 | missing |  |
| SetFactionInactive | 0x5d1e50 | missing | 1 |
| SetFactionActive | 0x5d1ee0 | missing | 1 |
| IsFactionInactive | 0x5d0740 | missing | 1 |
| ExpandFactionHeader | 0x5d2000 | missing | 1 |
| ExpandAllFactionHeaders | 0x5d1fe0 | missing |  |
| SetSelectedFaction | 0x5d07b0 | missing | 1 |
| GetSelectedFaction | 0x5d0820 | missing | 8 |

## 0xad0c30: globals, 31

traced 23, built 3, stub 3, missing 2, unchecked 0

| Name | Wow.exe | Status | Uses |
| --- | --- | --- | --- |
| PetHasActionBar | 0x5d3720 | traced | 5 |
| GetPetActionInfo | 0x5d4ec0 | traced | 2 |
| GetPetActionCooldown | 0x5d5280 | traced | 1 |
| GetPetActionsUsable | 0x5d53c0 | built |  |
| GetPetActionSlotUsable | 0x5d5400 | traced | 1 |
| IsPetAttackActive | 0x5d3160 | built |  |
| PickupPetAction | 0x5d65c0 | missing | 4 |
| TogglePetAutocast | 0x5d66f0 | traced | 1 |
| CastPetAction | 0x5d67b0 | traced | 3 |
| PetPassiveMode | 0x5d54c0 | traced | 1 |
| PetDefensiveMode | 0x5d54f0 | traced | 1 |
| PetAggressiveMode | 0x5d5520 | traced | 1 |
| PetWait | 0x5d5550 | traced | 1 |
| PetFollow | 0x5d5580 | traced | 1 |
| PetAttack | 0x5d55b0 | traced | 1 |
| PetStopAttack | 0x5d5640 | traced |  |
| PetAbandon | 0x5d5650 | traced | 1 |
| PetDismiss | 0x5d5660 | traced | 1 |
| PetRename | 0x5d5670 | missing | 1 |
| PetCanBeAbandoned | 0x5d3780 | traced | 4 |
| PetCanBeDismissed | 0x5d3820 | traced | 1 |
| PetCanBeRenamed | 0x5d38c0 | traced | 1 |
| GetPetTimeRemaining | 0x5d3180 | traced |  |
| HasPetUI | 0x5d3960 | traced | 8 |
| GetPetExperience | 0x5d3a20 | traced | 1 |
| GetPetHappiness | 0x5d3b00 | traced | 1 |
| GetPetFoodTypes | 0x5d3bd0 | stub | 3 |
| GetPetIcon | 0x5d3ce0 | traced | 3 |
| GetPetTalentTree | 0x5d3d80 | stub | 2 |
| GetPossessInfo | 0x5d5820 | stub | 2 |
| IsPetAttackAction | 0x5d5a10 | built | 2 |

## 0xad0d50: globals, 22

traced 5, built 11, stub 0, missing 6, unchecked 0

| Name | Wow.exe | Status | Uses |
| --- | --- | --- | --- |
| ContainerIDToInventoryID | 0x5d6f60 | traced | 1 |
| GetContainerNumSlots | 0x5d74a0 | built | 4 |
| GetContainerItemInfo | 0x5d7a90 | traced | 11 |
| GetContainerItemID | 0x5d7d00 | built | 1 |
| GetContainerItemLink | 0x5d7c80 | built | 3 |
| GetContainerItemCooldown | 0x5d7d90 | built | 3 |
| PickupContainerItem | 0x5d7ff0 | built | 7 |
| SplitContainerItem | 0x5d84f0 | built | 3 |
| UseContainerItem | 0x5d8650 | built | 5 |
| SocketContainerItem | 0x5d8b10 | built | 1 |
| ShowContainerSellCursor | 0x5d8bd0 | built | 1 |
| SetBagPortraitTexture | 0x5d7180 | traced | 2 |
| GetBagName | 0x5d8c70 | built | 1 |
| GetContainerItemDurability | 0x5d7ef0 | missing | 1 |
| GetContainerNumFreeSlots | 0x5d7590 | traced | 2 |
| GetContainerFreeSlots | 0x5d7820 | missing | 1 |
| GetContainerItemPurchaseInfo | 0x5d8d80 | built | 1 |
| GetContainerItemPurchaseItem | 0x5d8f70 | missing | 1 |
| ContainerRefundItemPurchase | 0x5d91b0 | missing | 4 |
| GetMaxArenaCurrency | 0x5d6ff0 | missing |  |
| GetContainerItemGems | 0x5d9300 | missing | 1 |
| GetContainerItemQuestInfo | 0x5d9400 | traced | 2 |

## 0xad0e80: globals, 36

traced 0, built 0, stub 0, missing 36, unchecked 0

| Name | Wow.exe | Status | Uses |
| --- | --- | --- | --- |
| CloseTradeSkill | 0x5da8b0 | missing | 2 |
| GetNumTradeSkills | 0x5da120 | missing | 3 |
| GetTradeSkillInfo | 0x5db2a0 | missing | 3 |
| SelectTradeSkill | 0x5da900 | missing | 1 |
| GetTradeSkillSelectionIndex | 0x5da970 | missing | 8 |
| GetTradeSkillCooldown | 0x5da9a0 | missing | 2 |
| GetTradeSkillIcon | 0x5db550 | missing | 1 |
| GetTradeSkillNumMade | 0x5db6e0 | missing | 1 |
| GetTradeSkillLine | 0x5db810 | missing | 3 |
| GetTradeSkillItemLink | 0x5dba70 | missing | 1 |
| SetTradeSkillItemNameFilter | 0x5dd070 | missing | 4 |
| GetTradeSkillItemNameFilter | 0x5da150 | missing |  |
| SetTradeSkillItemLevelFilter | 0x5dd090 | missing | 2 |
| GetTradeSkillItemLevelFilter | 0x5da170 | missing |  |
| GetTradeSkillNumReagents | 0x5dbba0 | missing | 1 |
| GetTradeSkillReagentInfo | 0x5de400 | missing | 1 |
| GetTradeSkillReagentItemLink | 0x5dbcc0 | missing | 1 |
| GetTradeSkillTools | 0x5de620 | missing | 1 |
| GetTradeSkillDescription | 0x5dbe10 | missing | 2 |
| GetTradeSkillSubClasses | 0x5daa70 | missing | 1 |
| GetTradeSkillInvSlots | 0x5dbf10 | missing | 3 |
| SetTradeSkillSubClassFilter | 0x5dd0f0 | missing | 2 |
| GetTradeSkillSubClassFilter | 0x5da1b0 | missing | 2 |
| SetTradeSkillInvSlotFilter | 0x5dd230 | missing | 3 |
| GetTradeSkillInvSlotFilter | 0x5dbf90 | missing | 3 |
| TradeSkillOnlyShowMakeable | 0x5dd3e0 | missing | 2 |
| TradeSkillOnlyShowSkillUps | 0x5dd420 | missing |  |
| CollapseTradeSkillSubClass | 0x5dd460 | missing | 2 |
| ExpandTradeSkillSubClass | 0x5dd500 | missing | 2 |
| GetFirstTradeSkill | 0x5dab70 | missing | 2 |
| GetTradeskillRepeatCount | 0x5da270 | missing | 2 |
| DoTradeSkill | 0x5dac00 | missing | 2 |
| GetTradeSkillRecipeLink | 0x5db920 | missing | 1 |
| StopTradeSkillRepeat | 0x5da2e0 | missing | 1 |
| GetTradeSkillListLink | 0x5dc0b0 | missing | 2 |
| IsTradeSkillLinked | 0x5da310 | missing | 2 |

## 0xad1020: globals, 67

traced 0, built 56, stub 3, missing 8, unchecked 0

| Name | Wow.exe | Status | Uses |
| --- | --- | --- | --- |
| GetNumQuestLogEntries | 0x5df010 | built | 9 |
| GetQuestLogTitle | 0x5e5cc0 | built | 13 |
| SelectQuestLogEntry | 0x5e02f0 | built | 4 |
| GetQuestLogSelection | 0x5df0a0 | built | 8 |
| SetAbandonQuest | 0x5df0d0 | built | 3 |
| GetAbandonQuestName | 0x5df0e0 | built | 5 |
| GetAbandonQuestItems | 0x5e3d60 | built | 2 |
| AbandonQuest | 0x5e4060 | built | 2 |
| IsUnitOnQuest | 0x5e4070 | built | 2 |
| GetQuestLogQuestText | 0x5e0340 | built | 2 |
| GetNumQuestLeaderBoards | 0x5e41a0 | built | 7 |
| GetQuestLogLeaderBoard | 0x5e5f60 | built | 5 |
| GetNumQuestItemDrops | 0x5e4260 | built | 1 |
| GetQuestLogItemDrop | 0x5e60d0 | built | 1 |
| GetQuestPOILeaderBoard | 0x5e6650 | built | 1 |
| GetQuestLogTimeLeft | 0x5e4320 | built | 1 |
| IsCurrentQuestFailed | 0x5e43f0 | built | 1 |
| GetNumQuestLogRewards | 0x5df150 | built | 1 |
| GetNumQuestLogChoices | 0x5df1d0 | built | 1 |
| GetQuestLogRewardInfo | 0x5e4490 | built | 1 |
| GetQuestLogChoiceInfo | 0x5e4660 | built | 1 |
| GetQuestLogItemLink | 0x5df250 | built | 2 |
| GetQuestLogSpellLink | 0x5e4840 | missing | 2 |
| GetQuestLogRewardMoney | 0x5e48f0 | built | 1 |
| GetQuestLogRewardXP | 0x5e49b0 | built | 1 |
| GetQuestLogRewardHonor | 0x5e4b70 | built | 1 |
| GetQuestLogRewardSpell | 0x5e4d10 | built | 2 |
| GetQuestLogRequiredMoney | 0x5df460 | built | 3 |
| GetQuestLogPushable | 0x5df520 | built | 2 |
| QuestLogPushQuest | 0x5e4ed0 | built | 2 |
| GetQuestTimers | 0x5e6240 | stub | 2 |
| GetQuestIndexForTimer | 0x5e4fb0 | built | 1 |
| CollapseQuestHeader | 0x5e5100 | built | 1 |
| ExpandQuestHeader | 0x5e5150 | built | 4 |
| GetQuestGreenRange | 0x5e51a0 | built | 1 |
| GetNumQuestWatches | 0x5df5d0 | built | 5 |
| IsQuestWatched | 0x5df610 | built | 4 |
| AddQuestWatch | 0x5e67c0 | built | 4 |
| RemoveQuestWatch | 0x5df700 | built | 3 |
| GetQuestIndexForWatch | 0x5df780 | built | 12 |
| GetQuestLogGroupNum | 0x5df870 | built | 1 |
| GetQuestResetTime | 0x5e6de0 | built | 1 |
| GetQuestLink | 0x5e51d0 | built | 3 |
| GetQuestLogRewardTitle | 0x5e4c10 | built | 1 |
| GetQuestLogRewardTalents | 0x5df3a0 | built | 1 |
| GetQuestLogRewardArenaPoints | 0x5df400 | built | 1 |
| GetQuestLogSpecialItemInfo | 0x5e52d0 | built | 3 |
| GetQuestLogSpecialItemCooldown | 0x5e53d0 | missing | 1 |
| IsQuestLogSpecialItemInRange | 0x5e54c0 | missing | 1 |
| UseQuestLogSpecialItem | 0x5e5640 | missing | 1 |
| ProcessQuestLogRewardFactions | 0x5df8a0 | built | 1 |
| GetNumQuestLogRewardFactions | 0x5df910 | built | 1 |
| GetQuestLogRewardFactionInfo | 0x5df940 | built | 1 |
| SortQuestWatches | 0x5e64b0 | stub | 2 |
| ShiftQuestWatches | 0x5dfba0 | built | 1 |
| GetQuestWatchIndex | 0x5dfc40 | built | 2 |
| QuestMapUpdateAllQuests | 0x5e63d0 | stub | 2 |
| GetQuestSortIndex | 0x5dfa10 | built | 1 |
| GetQuestWorldMapAreaID | 0x5e56c0 | built | 1 |
| QuestPOIUpdateTexture | 0x8e5250 | missing |  |
| QuestPOIUpdateIcons | 0x5e5740 | built | 1 |
| QuestPOIGetIconInfo | 0x5e0590 | built | 1 |
| QuestPOIGetQuestIDByIndex | 0x5dfa80 | missing |  |
| QuestPOIGetQuestIDByVisibleIndex | 0x5e5750 | built | 2 |
| GetQuestLogCompletionText | 0x5e06d0 | built | 2 |
| SetPOIIconOverlapDistance | 0x5dfb00 | missing |  |
| SetPOIIconOverlapPushDistance | 0x5dfb40 | missing |  |

## 0xad1270: globals, 33

traced 3, built 16, stub 1, missing 13, unchecked 0

| Name | Wow.exe | Status | Uses |
| --- | --- | --- | --- |
| GetInventorySlotInfo | 0x5e7d60 | built | 3 |
| GetInventoryItemsForSlot | 0x5e95c0 | missing | 1 |
| GetInventoryItemTexture | 0x5e9bc0 | built | 10 |
| GetInventoryItemBroken | 0x5e9d80 | built | 1 |
| GetInventoryItemCount | 0x5e9e40 | built | 4 |
| GetInventoryItemQuality | 0x5ea040 | built |  |
| GetInventoryItemCooldown | 0x5e7e60 | built | 2 |
| GetInventoryItemDurability | 0x5ea170 | built | 1 |
| GetInventoryItemLink | 0x5ea270 | built | 4 |
| GetInventoryItemID | 0x5ea3e0 | built | 4 |
| GetInventoryItemGems | 0x5ea4f0 | missing | 1 |
| KeyRingButtonIDToInvSlotID | 0x5e7700 | missing | 1 |
| PickupInventoryItem | 0x5ea5f0 | built | 7 |
| UseInventoryItem | 0x5ea630 | built | 3 |
| SocketInventoryItem | 0x5ea6a0 | missing | 1 |
| IsInventoryItemLocked | 0x5ea6e0 | built | 5 |
| PutItemInBag | 0x5ea780 | built | 3 |
| PutItemInBackpack | 0x5ea7f0 | built | 2 |
| PickupBagFromSlot | 0x5ea840 | built | 3 |
| CursorCanGoInSlot | 0x5ea880 | built | 3 |
| ShowInventorySellCursor | 0x5ea930 | missing |  |
| SetInventoryPortraitTexture | 0x5ea9b0 | missing |  |
| GetGuildInfo | 0x5eaaf0 | stub | 5 |
| GetInventoryAlertStatus | 0x5e7fa0 | traced | 1 |
| UpdateInventoryAlertStatus | 0x5eac00 | missing |  |
| OffhandHasWeapon | 0x5eac10 | traced | 1 |
| HasInspectHonorData | 0x5e7780 | missing | 1 |
| RequestInspectHonorData | 0x5eac90 | missing | 1 |
| GetInspectHonorData | 0x5e77c0 | missing | 1 |
| GetInspectArenaTeamData | 0x5e8030 | missing | 3 |
| ClearInspectPlayer | 0x5e7890 | missing | 1 |
| GetWeaponEnchantInfo | 0x5eaca0 | traced | 1 |
| HasWandEquipped | 0x5eae90 | missing | 1 |

## 0xad13a4: Cooldown methods, 5

traced 1, built 4, stub 0, missing 0, unchecked 0

| Name | Wow.exe | Status | Uses |
| --- | --- | --- | --- |
| SetCooldown | 0x5ece80 | traced | 1 |
| SetReverse | 0x5ec9a0 | built |  |
| GetReverse | 0x5ec9f0 | built |  |
| SetDrawEdge | 0x5eca30 | built |  |
| GetDrawEdge | 0x5eca80 | built |  |

## 0xad1938: globals, 52

traced 5, built 25, stub 0, missing 22, unchecked 0

| Name | Wow.exe | Status | Uses |
| --- | --- | --- | --- |
| JumpOrAscendStart | 0x5fbf80 | built |  |
| AscendStop | 0x5fc0a0 | built |  |
| DescendStop | 0x5fc140 | built |  |
| ToggleRun | 0x5faae0 | built |  |
| ToggleAutoRun | 0x5fc190 | built |  |
| MoveForwardStart | 0x5fc200 | built |  |
| MoveForwardStop | 0x5fc250 | built |  |
| MoveBackwardStart | 0x5fc290 | built |  |
| MoveBackwardStop | 0x5fc2e0 | built |  |
| TurnLeftStart | 0x5fc320 | built |  |
| TurnLeftStop | 0x5fc360 | built |  |
| TurnRightStart | 0x5fc3b0 | built |  |
| TurnRightStop | 0x5fc3f0 | built |  |
| StrafeLeftStart | 0x5fc440 | built |  |
| StrafeLeftStop | 0x5fc490 | built |  |
| StrafeRightStart | 0x5fc4d0 | built |  |
| StrafeRightStop | 0x5fc520 | built |  |
| PitchUpStart | 0x5fc8e0 | built |  |
| PitchUpStop | 0x5fc570 | built |  |
| PitchDownStart | 0x5fc920 | built |  |
| PitchDownStop | 0x5fc5c0 | built |  |
| TurnOrActionStart | 0x5fc610 | missing |  |
| TurnOrActionStop | 0x5fc680 | missing |  |
| CameraOrSelectOrMoveStart | 0x5fc6c0 | missing |  |
| CameraOrSelectOrMoveStop | 0x5fc730 | missing |  |
| MoveAndSteerStart | 0x5fc780 | missing |  |
| MoveAndSteerStop | 0x5fc830 | missing |  |
| SetMouselookOverrideBinding | 0x5fd550 | missing |  |
| MouselookStart | 0x5fcc10 | missing |  |
| MouselookStop | 0x5fc890 | missing |  |
| IsMouselooking | 0x5f9dd0 | missing |  |
| VehicleExit | 0x5fb660 | traced | 5 |
| VehiclePrevSeat | 0x5fb6d0 | missing |  |
| VehicleNextSeat | 0x5fb720 | missing |  |
| VehicleAimUpStart | 0x5fc8e0 | built | 1 |
| VehicleAimUpStop | 0x5fc570 | built | 1 |
| VehicleAimDownStart | 0x5fc920 | built | 1 |
| VehicleAimDownStop | 0x5fc5c0 | built | 1 |
| VehicleAimIncrement | 0x5fb770 | missing |  |
| VehicleAimDecrement | 0x5fb7d0 | missing |  |
| VehicleAimRequestAngle | 0x5fb820 | missing |  |
| VehicleAimGetAngle | 0x5f9e10 | missing |  |
| VehicleAimRequestNormAngle | 0x5fb8c0 | traced | 1 |
| VehicleAimGetNormAngle | 0x5f9e60 | missing |  |
| VehicleAimSetNormPower | 0x5f9f10 | missing |  |
| VehicleAimGetNormPower | 0x5f9550 | missing |  |
| IsUsingVehicleControls | 0x5fb970 | missing |  |
| CanExitVehicle | 0x5fb9c0 | traced | 3 |
| CanSwitchVehicleSeats | 0x5fba10 | missing |  |
| IsVehicleAimAngleAdjustable | 0x5f9f70 | traced | 1 |
| IsVehicleAimPowerAdjustable | 0x5f9fe0 | traced |  |
| DetectWowMouse | 0x5fa050 | missing | 1 |

## 0xad2060: globals, 22

traced 6, built 2, stub 0, missing 14, unchecked 0

| Name | Wow.exe | Status | Uses |
| --- | --- | --- | --- |
| CameraZoomIn | 0x6017e0 | built |  |
| CameraZoomOut | 0x601840 | built |  |
| MoveViewInStart | 0x5ff080 | missing |  |
| MoveViewInStop | 0x5ff0a0 | missing |  |
| MoveViewOutStart | 0x5ff0d0 | missing |  |
| MoveViewOutStop | 0x5ff0f0 | missing |  |
| MoveViewLeftStart | 0x5ff170 | missing |  |
| MoveViewLeftStop | 0x5ff190 | missing |  |
| MoveViewRightStart | 0x5ff120 | missing |  |
| MoveViewRightStop | 0x5ff140 | missing |  |
| MoveViewUpStart | 0x5ff1c0 | missing |  |
| MoveViewUpStop | 0x5ff1e0 | missing |  |
| MoveViewDownStart | 0x5ff210 | missing |  |
| MoveViewDownStop | 0x5ff230 | missing |  |
| SetView | 0x6039b0 | traced |  |
| SaveView | 0x5ff260 | traced |  |
| ResetView | 0x604c80 | traced |  |
| NextView | 0x604ce0 | traced |  |
| PrevView | 0x604d10 | traced |  |
| FlipCameraYaw | 0x5ff2c0 | traced |  |
| VehicleCameraZoomIn | 0x6018a0 | missing |  |
| VehicleCameraZoomOut | 0x6018b0 | missing |  |

## 0xad2184: globals, 7

traced 1, built 3, stub 0, missing 3, unchecked 0

| Name | Wow.exe | Status | Uses |
| --- | --- | --- | --- |
| GetTime | 0x6081f0 | built |  |
| GetGameTime | 0x608230 | built |  |
| ConsoleExec | 0x608270 | traced | 2 |
| ReadFile | 0x510bb0 | missing |  |
| DeleteFile | 0x510bb0 | missing |  |
| AppendToFile | 0x510bb0 | missing |  |
| GetAccountExpansionLevel | 0x4ddc20 | built | 1 |

## 0xad21d8: globals, 169

traced 62, built 72, stub 9, missing 26, unchecked 0

| Name | Wow.exe | Status | Uses |
| --- | --- | --- | --- |
| UnitExists | 0x60c2a0 | built | 29 |
| UnitIsVisible | 0x60c350 | built | 3 |
| UnitIsUnit | 0x60c3d0 | built | 24 |
| UnitIsPlayer | 0x60c4b0 | built | 9 |
| UnitIsInMyGuild | 0x60c550 | missing | 1 |
| UnitIsCorpse | 0x60c6f0 | traced | 1 |
| UnitIsPartyLeader | 0x60c770 | traced | 4 |
| UnitGroupRolesAssigned | 0x60c810 | built | 2 |
| UnitIsRaidOfficer | 0x60c8a0 | traced | 5 |
| UnitInParty | 0x60c920 | traced | 5 |
| UnitPlayerOrPetInParty | 0x60c9a0 | built | 1 |
| UnitInRaid | 0x60ca20 | traced | 7 |
| UnitPlayerOrPetInRaid | 0x60cb20 | built | 1 |
| UnitPlayerControlled | 0x60cba0 | built | 3 |
| UnitIsAFK | 0x60cc30 | traced | 3 |
| UnitIsDND | 0x60cd50 | traced | 3 |
| UnitIsPVP | 0x60ce20 | built | 4 |
| UnitIsPVPSanctuary | 0x60cf20 | traced |  |
| UnitIsPVPFreeForAll | 0x60cfb0 | traced | 3 |
| UnitFactionGroup | 0x60d0a0 | built | 18 |
| UnitReaction | 0x60d280 | built | 1 |
| UnitIsEnemy | 0x60d330 | built | 1 |
| UnitIsFriend | 0x60d3d0 | built | 3 |
| UnitCanCooperate | 0x60d530 | built | 6 |
| UnitCanAssist | 0x60d690 | built | 4 |
| UnitCanAttack | 0x60d730 | built | 10 |
| UnitIsCharmed | 0x60d7d0 | traced | 1 |
| UnitIsPossessed | 0x60d860 | traced | 2 |
| PlayerCanTeleport | 0x60d8f0 | missing | 1 |
| UnitClassification | 0x60d970 | traced | 1 |
| UnitSelectionColor | 0x60da00 | built | 2 |
| UnitGUID | 0x60e630 | built | 4 |
| UnitName | 0x60e740 | traced | 110 |
| UnitPVPName | 0x60e9a0 | built | 3 |
| UnitXP | 0x60ea60 | built | 3 |
| UnitXPMax | 0x60eae0 | built | 3 |
| UnitHealth | 0x60eb60 | built | 6 |
| UnitHealthMax | 0x60ec60 | built | 2 |
| UnitMana | 0x60ed40 | built |  |
| UnitManaMax | 0x60ef40 | built |  |
| UnitPower | 0x60ed40 | built | 6 |
| UnitPowerMax | 0x60ef40 | built | 6 |
| UnitPowerType | 0x60f100 | built | 4 |
| UnitOnTaxi | 0x60f350 | traced | 1 |
| UnitIsFeignDeath | 0x60f3d0 | traced |  |
| UnitIsDead | 0x60f480 | traced | 10 |
| UnitIsGhost | 0x60f580 | traced | 4 |
| UnitIsDeadOrGhost | 0x60f680 | traced | 6 |
| UnitIsConnected | 0x60f790 | built | 16 |
| UnitAffectingCombat | 0x60f860 | built | 6 |
| UnitSex | 0x60f8e0 | built | 2 |
| UnitLevel | 0x60f9e0 | traced | 45 |
| GetMoney | 0x60fba0 | built | 23 |
| GetHonorCurrency | 0x60fc40 | stub | 2 |
| GetArenaCurrency | 0x60fcc0 | stub | 2 |
| UnitRace | 0x60fd40 | built | 5 |
| UnitClass | 0x60fec0 | built | 23 |
| UnitClassBase | 0x610040 | traced | 1 |
| UnitResistance | 0x6101a0 | traced | 2 |
| UnitStat | 0x610300 | traced | 2 |
| UnitAttackBothHands | 0x610450 | missing | 1 |
| UnitDamage | 0x610860 | traced | 1 |
| UnitRangedDamage | 0x610550 | traced | 2 |
| UnitRangedAttack | 0x6107d0 | missing | 1 |
| UnitAttackSpeed | 0x610a00 | traced | 4 |
| UnitAttackPower | 0x610b60 | traced | 1 |
| UnitRangedAttackPower | 0x610ca0 | traced | 1 |
| UnitDefense | 0x610de0 | missing | 2 |
| UnitArmor | 0x610ec0 | traced | 1 |
| UnitCharacterPoints | 0x610fb0 | built | 5 |
| UnitBuff | 0x614ca0 | built | 3 |
| UnitDebuff | 0x614cf0 | built | 3 |
| UnitAura | 0x614d40 | built | 1 |
| UnitIsTapped | 0x611130 | traced | 1 |
| UnitIsTappedByPlayer | 0x6111b0 | traced | 1 |
| UnitIsTappedByAllThreatList | 0x611230 | traced | 1 |
| UnitIsTrivial | 0x6112b0 | traced |  |
| UnitHasRelicSlot | 0x611330 | built | 8 |
| SetPortraitTexture | 0x6113e0 | built | 36 |
| HasFullControl | 0x611600 | traced | 2 |
| GetComboPoints | 0x611670 | traced | 2 |
| IsInGuild | 0x60db20 | traced | 8 |
| IsGuildLeader | 0x60db80 | missing | 10 |
| IsArenaTeamCaptain | 0x60dc70 | missing | 4 |
| IsInArenaTeam | 0x60dbf0 | missing | 2 |
| IsResting | 0x60dd40 | built | 2 |
| GetCombatRating | 0x60ddb0 | built | 22 |
| GetCombatRatingBonus | 0x60de70 | built | 18 |
| GetMaxCombatRatingBonus | 0x6082c0 | missing | 1 |
| GetDodgeChance | 0x60df30 | built | 1 |
| GetBlockChance | 0x60df90 | built | 1 |
| GetShieldBlock | 0x60dff0 | built | 1 |
| GetParryChance | 0x60e070 | built | 1 |
| GetCritChanceFromAgility | 0x60e130 | stub | 3 |
| GetSpellCritChanceFromIntellect | 0x60e1b0 | stub | 3 |
| GetCritChance | 0x60e0d0 | built | 1 |
| GetRangedCritChance | 0x60e230 | built | 1 |
| GetSpellCritChance | 0x60e290 | built | 4 |
| GetSpellBonusDamage | 0x60e310 | built | 2 |
| GetSpellBonusHealing | 0x60e3b0 | built | 1 |
| GetPetSpellBonusDamage | 0x60e410 | traced | 1 |
| GetSpellPenetration | 0x60e470 | traced | 2 |
| GetArmorPenetration | 0x60e4e0 | built | 2 |
| GetAttackPowerForStat | 0x60e560 | stub | 2 |
| UnitCreatureType | 0x611780 | built |  |
| UnitCreatureFamily | 0x611820 | traced | 6 |
| GetResSicknessDuration | 0x6118c0 | built | 1 |
| GetPVPSessionStats | 0x611a20 | built | 2 |
| GetPVPYesterdayStats | 0x611ad0 | built | 2 |
| GetPVPLifetimeStats | 0x611b80 | built | 2 |
| UnitPVPRank | 0x611c40 | stub | 1 |
| GetPVPRankInfo | 0x611cb0 | built | 2 |
| GetPVPRankProgress | 0x608560 | stub | 1 |
| UnitCastingInfo | 0x611df0 | built | 6 |
| UnitChannelInfo | 0x612090 | built | 6 |
| IsLoggedIn | 0x60a450 | missing |  |
| IsFlyableArea | 0x612260 | missing |  |
| IsIndoors | 0x612300 | missing |  |
| IsOutdoors | 0x612360 | missing |  |
| IsOutOfBounds | 0x6123c0 | missing | 1 |
| IsFalling | 0x612430 | built | 1 |
| IsSwimming | 0x6124a0 | built |  |
| IsFlying | 0x612500 | built |  |
| IsMounted | 0x6125a0 | built |  |
| IsStealthed | 0x612610 | built |  |
| UnitIsSameServer | 0x612670 | missing | 2 |
| GetUnitHealthModifier | 0x6127f0 | traced | 2 |
| GetUnitMaxHealthModifier | 0x612870 | traced | 2 |
| GetUnitPowerModifier | 0x612900 | traced | 1 |
| GetUnitHealthRegenRateFromSpirit | 0x612980 | traced | 2 |
| GetUnitManaRegenRateFromSpirit | 0x612a00 | traced | 2 |
| GetManaRegen | 0x612a90 | built | 1 |
| GetPowerRegen | 0x612b40 | missing |  |
| GetRuneCooldown | 0x613020 | built | 1 |
| GetRuneCount | 0x613140 | missing |  |
| GetRuneType | 0x6131e0 | built | 2 |
| ReportPlayerIsPVPAFK | 0x612d50 | missing | 4 |
| PlayerIsPVPInactive | 0x612e20 | missing | 11 |
| GetExpertise | 0x612bf0 | built | 1 |
| GetExpertisePercent | 0x612cb0 | built | 1 |
| UnitInBattleground | 0x60caa0 | stub | 4 |
| UnitInRange | 0x612f10 | traced | 1 |
| GetUnitSpeed | 0x613290 | traced |  |
| GetUnitPitch | 0x613330 | missing |  |
| UnitInVehicle | 0x6133d0 | traced | 1 |
| UnitUsingVehicle | 0x6134a0 | traced | 1 |
| UnitControllingVehicle | 0x613570 | traced | 1 |
| UnitInVehicleControlSeat | 0x613700 | traced |  |
| UnitHasVehicleUI | 0x613740 | traced | 18 |
| UnitTargetsVehicleInRaidUI | 0x613780 | traced | 1 |
| UnitVehicleSkin | 0x6137d0 | traced | 3 |
| UnitVehicleSeatCount | 0x613830 | traced |  |
| UnitVehicleSeatInfo | 0x6138c0 | missing | 2 |
| UnitSwitchToVehicleSeat | 0x6139b0 | traced | 1 |
| CanSwitchVehicleSeat | 0x608580 | traced | 1 |
| GetVehicleUIIndicator | 0x614e60 | traced | 1 |
| GetVehicleUIIndicatorSeat | 0x614ef0 | traced | 1 |
| UnitThreatSituation | 0x613a60 | traced | 2 |
| UnitDetailedThreatSituation | 0x613b40 | traced | 1 |
| UnitIsControlling | 0x613c90 | traced | 3 |
| EjectPassengerFromSeat | 0x613e10 | missing | 1 |
| CanEjectPassengerFromSeat | 0x613d20 | missing | 1 |
| RespondInstanceLock | 0x613ed0 | traced | 2 |
| GetPlayerFacing | 0x60a490 | traced |  |
| GetPlayerInfoByGUID | 0x613f90 | missing | 1 |
| GetItemStats | 0x608690 | missing |  |
| GetItemStatDelta | 0x608760 | missing |  |
| IsXPUserDisabled | 0x614140 | stub | 3 |
| FillLocalizedClassList | 0x60a510 | built | 2 |

## 0xad2ae0: GameTooltip methods, 69

traced 9, built 57, stub 0, missing 3, unchecked 0

| Name | Wow.exe | Status | Uses |
| --- | --- | --- | --- |
| AddFontStrings | 0x6201f0 | built |  |
| SetMinimumWidth | 0x61d040 | traced | 13 |
| GetMinimumWidth | 0x61d0d0 | traced | 1 |
| SetPadding | 0x61d150 | built | 1 |
| GetPadding | 0x61d1c0 | missing |  |
| IsOwned | 0x61d210 | built | 41 |
| GetOwner | 0x61d350 | built | 11 |
| SetOwner | 0x61eb40 | traced | 295 |
| GetAnchorType | 0x61d650 | built | 4 |
| SetAnchorType | 0x61d3d0 | traced | 2 |
| ClearLines | 0x61d7d0 | built | 3 |
| AddLine | 0x620340 | traced | 182 |
| AddDoubleLine | 0x6203f0 | traced | 29 |
| AddTexture | 0x61d810 | built | 9 |
| SetText | 0x6204e0 | traced | 1392 |
| AppendText | 0x61ee90 | built | 5 |
| FadeOut | 0x61d940 | built | 1 |
| SetHyperlink | 0x62dae0 | built | 4 |
| SetAction | 0x631000 | built | 1 |
| SetPetAction | 0x625470 | built | 1 |
| SetShapeshift | 0x625630 | built | 1 |
| SetPossession | 0x6257c0 | built | 1 |
| SetTracking | 0x625940 | built | 1 |
| SetSpell | 0x6259e0 | built | 1 |
| SetSpellByID | 0x625b90 | built | 2 |
| SetGlyph | 0x625d00 | built | 1 |
| SetInventoryItem | 0x62e050 | built | 10 |
| SetLootItem | 0x62e520 | built | 1 |
| SetQuestItem | 0x62e670 | built | 2 |
| SetQuestLogItem | 0x62e790 | built | 2 |
| SetTrainerService | 0x62e900 | built | 1 |
| SetTradeSkillItem | 0x62eae0 | built | 2 |
| SetMerchantItem | 0x62ed70 | built | 1 |
| SetMerchantCostItem | 0x62ee70 | built | 1 |
| SetTradePlayerItem | 0x62eff0 | traced | 3 |
| SetTradeTargetItem | 0x62f1e0 | traced | 2 |
| SetBagItem | 0x62f420 | built | 2 |
| SetUnit | 0x625e10 | built | 8 |
| SetUnitBuff | 0x6262c0 | built | 4 |
| SetUnitDebuff | 0x626350 | built | 11 |
| SetUnitAura | 0x626240 | built | 4 |
| SetTalent | 0x62f740 | built | 4 |
| SetSendMailItem | 0x62f8b0 | built | 1 |
| SetInboxItem | 0x62f9e0 | built | 3 |
| SetAuctionSellItem | 0x62fc20 | built | 1 |
| SetAuctionItem | 0x62fcf0 | built | 1 |
| NumLines | 0x61d9c0 | built | 2 |
| SetQuestRewardSpell | 0x6263e0 | built | 2 |
| SetQuestLogRewardSpell | 0x626440 | built | 2 |
| SetHyperlinkCompareItem | 0x631b60 | built | 6 |
| SetBuybackItem | 0x62ff60 | built | 3 |
| SetLootRollItem | 0x6300a0 | built | 2 |
| SetSocketedItem | 0x6301a0 | missing | 2 |
| SetSocketGem | 0x630250 | built | 1 |
| SetExistingSocketGem | 0x630370 | built | 2 |
| SetGuildBankItem | 0x6304a0 | built | 1 |
| IsUnit | 0x61da20 | built | 1 |
| GetUnit | 0x61dad0 | built |  |
| GetItem | 0x61ef10 | built | 1 |
| GetSpell | 0x61f0f0 | built |  |
| SetTotem | 0x6205c0 | built | 2 |
| SetCurrencyToken | 0x630620 | built | 1 |
| SetBackpackToken | 0x6307e0 | built | 1 |
| IsEquippedItem | 0x61f1f0 | built | 1 |
| SetQuestLogSpecialItem | 0x630990 | built | 1 |
| SetEquipmentSet | 0x6264d0 | built | 1 |
| SetFrameStack | 0x626560 | missing | 2 |
| SetLFGDungeonReward | 0x630a80 | built | 2 |
| SetLFGCompletionReward | 0x630b90 | built | 1 |

## 0xad93d8: globals, 31

traced 0, built 1, stub 2, missing 28, unchecked 0

| Name | Wow.exe | Status | Uses |
| --- | --- | --- | --- |
| GetNumFriends | 0x6b4060 | built | 3 |
| GetFriendInfo | 0x6b4130 | missing | 13 |
| SetSelectedFriend | 0x6b4400 | missing | 1 |
| GetSelectedFriend | 0x6b44b0 | missing | 1 |
| AddOrRemoveFriend | 0x6b7b70 | missing | 1 |
| AddFriend | 0x6b6af0 | missing | 5 |
| RemoveFriend | 0x6b7bd0 | missing | 3 |
| ShowFriends | 0x6b44f0 | missing | 1 |
| SetFriendNotes | 0x6b7c90 | missing | 2 |
| GetNumIgnores | 0x6b4560 | stub | 1 |
| GetIgnoreName | 0x6b4620 | missing | 2 |
| SetSelectedIgnore | 0x6b48a0 | missing | 1 |
| GetSelectedIgnore | 0x6b4a00 | missing | 2 |
| AddOrDelIgnore | 0x6b6ba0 | missing | 2 |
| AddIgnore | 0x6b6c00 | missing | 3 |
| DelIgnore | 0x6b7d70 | missing | 3 |
| GetNumMutes | 0x6b45c0 | missing | 1 |
| GetMuteName | 0x6b4760 | missing | 2 |
| SetSelectedMute | 0x6b4950 | missing | 2 |
| GetSelectedMute | 0x6b4a40 | missing | 2 |
| AddOrDelMute | 0x6b6bd0 | missing | 1 |
| AddMute | 0x6b6c30 | missing | 4 |
| DelMute | 0x6b7da0 | missing | 3 |
| IsIgnored | 0x6b6c60 | missing |  |
| IsMuted | 0x6b6cf0 | missing | 3 |
| IsIgnoredOrMuted | 0x6b6d80 | missing |  |
| SendWho | 0x6b6b50 | missing | 3 |
| GetNumWhoResults | 0x6b33d0 | missing | 1 |
| GetWhoInfo | 0x6b4a80 | missing | 2 |
| SetWhoToUI | 0x6b3430 | stub | 3 |
| SortWho | 0x6b4eb0 | missing | 2 |

## 0xadb8e0: globals, 11

traced 0, built 10, stub 1, missing 0, unchecked 0

| Name | Wow.exe | Status | Uses |
| --- | --- | --- | --- |
| CombatLogResetFilter | 0x74fa60 | built | 2 |
| CombatLogAddFilter | 0x74ff70 | built | 4 |
| CombatLogSetRetentionTime | 0x74d5b0 | built |  |
| CombatLogGetRetentionTime | 0x74d9e0 | built |  |
| CombatLogGetNumEntries | 0x74fa70 | built | 1 |
| CombatLogSetCurrentEntry | 0x74fae0 | built | 1 |
| CombatLogGetCurrentEntry | 0x74f2b0 | built | 2 |
| CombatLogAdvanceEntry | 0x74fc20 | built | 1 |
| CombatLogClearEntries | 0x751120 | built |  |
| CombatLog_Object_IsA | 0x74d600 | built |  |
| CombatTextSetActiveUnit | 0x74d580 | stub | 3 |

## 0xaf29c0: globals, 15

traced 1, built 0, stub 5, missing 9, unchecked 0

| Name | Wow.exe | Status | Uses |
| --- | --- | --- | --- |
| VoiceEnumerateOutputDevices | 0x7dab80 | missing | 1 |
| VoiceEnumerateCaptureDevices | 0x7dac40 | missing | 1 |
| VoiceSelectOutputDevice | 0x7dacf0 | missing | 1 |
| VoiceSelectCaptureDevice | 0x7dae40 | missing | 1 |
| VoiceGetCurrentOutputDevice | 0x7daf90 | missing |  |
| VoiceGetCurrentCaptureDevice | 0x7dafe0 | missing |  |
| GetVoiceStatus | 0x7db8d0 | traced | 10 |
| GetNumVoiceSessions | 0x7db030 | stub | 6 |
| GetVoiceSessionInfo | 0x7db0b0 | stub | 5 |
| GetVoiceCurrentSessionID | 0x7db1f0 | stub | 3 |
| SetActiveVoiceChannelBySessionID | 0x7db280 | missing | 2 |
| GetNumVoiceSessionMembersBySessionID | 0x7db370 | stub | 1 |
| GetVoiceSessionMemberInfoBySessionID | 0x7deef0 | missing | 1 |
| VoiceIsDisabledByClient | 0x7dc910 | missing | 2 |
| UnitIsTalking | 0x7df0b0 | stub | 3 |

## 0xaf51c8: globals, 11

traced 7, built 3, stub 0, missing 1, unchecked 0

| Name | Wow.exe | Status | Uses |
| --- | --- | --- | --- |
| SpellIsTargeting | 0x7fdcd0 | traced | 5 |
| SpellCanTargetItem | 0x7fdd10 | traced | 2 |
| SpellTargetItem | 0x8007e0 | traced | 1 |
| SpellCanTargetUnit | 0x804190 | traced |  |
| SpellTargetUnit | 0x80dc00 | traced | 1 |
| SpellCanTargetGlyph | 0x7fdd60 | missing |  |
| SpellStopTargeting | 0x809e30 | traced | 3 |
| SpellStopCasting | 0x809ea0 | built | 2 |
| CancelUnitBuff | 0x804220 | built | 5 |
| CancelItemTempEnchantment | 0x8021d0 | traced | 2 |
| CannotBeResurrected | 0x802270 | built | 2 |

## 0xaf5848: globals, 7

traced 1, built 1, stub 0, missing 5, unchecked 0

| Name | Wow.exe | Status | Uses |
| --- | --- | --- | --- |
| GetText | 0x81b720 | missing | 1 |
| GetNumFrames | 0x81bab0 | missing |  |
| EnumerateFrames | 0x81b9c0 | missing |  |
| CreateFont | 0x81b7b0 | built |  |
| CreateFrame | 0x81bb20 | traced | 91 |
| GetFramesRegisteredForEvent | 0x81be70 | missing |  |
| GetCurrentKeyBoardFocus | 0x81b820 | missing |  |

## 0xb2cb10: Model methods, 24

traced 8, built 11, stub 0, missing 5, unchecked 0

| Name | Wow.exe | Status | Uses |
| --- | --- | --- | --- |
| SetModel | 0x960530 | traced | 4 |
| GetModel | 0x9605d0 | missing |  |
| ClearModel | 0x960620 | built |  |
| SetPosition | 0x960660 | built |  |
| SetFacing | 0x9606e0 | built |  |
| SetModelScale | 0x960760 | built | 1 |
| SetSequence | 0x9607e0 | traced | 10 |
| SetSequenceTime | 0x9608b0 | built | 1 |
| SetCamera | 0x960970 | traced | 7 |
| SetLight | 0x960d20 | traced |  |
| GetLight | 0x960dd0 | missing |  |
| GetPosition | 0x960fc0 | built |  |
| GetFacing | 0x961040 | built |  |
| GetModelScale | 0x961090 | built |  |
| AdvanceTime | 0x9610e0 | built | 2 |
| ReplaceIconTexture | 0x961120 | built | 1 |
| SetFogColor | 0x9611a0 | traced | 1 |
| GetFogColor | 0x961200 | missing |  |
| SetFogNear | 0x9612d0 | traced | 1 |
| GetFogNear | 0x961350 | missing |  |
| SetFogFar | 0x9613a0 | traced | 1 |
| GetFogFar | 0x961420 | missing |  |
| ClearFog | 0x961470 | traced | 1 |
| SetGlow | 0x9614b0 | built | 2 |

## 0xb2cd30: MovieFrame methods, 3

traced 0, built 3, stub 0, missing 0, unchecked 0

| Name | Wow.exe | Status | Uses |
| --- | --- | --- | --- |
| StartMovie | 0x970660 | built | 2 |
| StopMovie | 0x970730 | built | 3 |
| EnableSubtitles | 0x970770 | built | 1 |

## 0xb2cd50: ColorSelect methods, 12

traced 5, built 7, stub 0, missing 0, unchecked 0

| Name | Wow.exe | Status | Uses |
| --- | --- | --- | --- |
| GetColorWheelTexture | 0x970830 | built |  |
| SetColorWheelTexture | 0x9708b0 | traced |  |
| GetColorWheelThumbTexture | 0x9709e0 | built |  |
| SetColorWheelThumbTexture | 0x970a60 | built |  |
| GetColorValueTexture | 0x970bc0 | built |  |
| SetColorValueTexture | 0x970c40 | built |  |
| GetColorValueThumbTexture | 0x970d70 | built |  |
| SetColorValueThumbTexture | 0x970df0 | built |  |
| SetColorHSV | 0x970f50 | traced |  |
| GetColorHSV | 0x970fd0 | traced |  |
| SetColorRGB | 0x971050 | traced | 2 |
| GetColorRGB | 0x9710d0 | traced | 14 |

## 0xb2cdb8: StatusBar methods, 12

traced 0, built 9, stub 0, missing 3, unchecked 0

| Name | Wow.exe | Status | Uses |
| --- | --- | --- | --- |
| GetOrientation | 0x971240 | built |  |
| SetOrientation | 0x971290 | built |  |
| GetMinMaxValues | 0x971360 | built | 27 |
| SetMinMaxValues | 0x9713c0 | built | 49 |
| GetValue | 0x9714f0 | built |  |
| SetValue | 0x971540 | built |  |
| GetStatusBarTexture | 0x9715d0 | built | 1 |
| SetStatusBarTexture | 0x971650 | built |  |
| GetStatusBarColor | 0x971800 | missing |  |
| SetStatusBarColor | 0x971910 | built | 42 |
| GetRotatesTexture | 0x971970 | missing |  |
| SetRotatesTexture | 0x9719d0 | missing |  |

## 0xb2ce20: Slider methods, 13

traced 0, built 13, stub 0, missing 0, unchecked 0

| Name | Wow.exe | Status | Uses |
| --- | --- | --- | --- |
| GetThumbTexture | 0x971a90 | built |  |
| SetThumbTexture | 0x971b10 | built |  |
| GetOrientation | 0x971c70 | built |  |
| SetOrientation | 0x971cc0 | built |  |
| GetMinMaxValues | 0x971d90 | built | 27 |
| SetMinMaxValues | 0x971df0 | built | 49 |
| GetValue | 0x971eb0 | built |  |
| SetValue | 0x971f00 | built |  |
| GetValueStep | 0x971f80 | built |  |
| SetValueStep | 0x971fd0 | built | 6 |
| Enable | 0x9720e0 | built |  |
| Disable | 0x972150 | built |  |
| IsEnabled | 0x972050 | built | 27 |

## 0xb2ce90: ScrollFrame methods, 9

traced 0, built 9, stub 0, missing 0, unchecked 0

| Name | Wow.exe | Status | Uses |
| --- | --- | --- | --- |
| SetScrollChild | 0x972210 | built |  |
| GetScrollChild | 0x972410 | built | 9 |
| SetHorizontalScroll | 0x972490 | built | 2 |
| SetVerticalScroll | 0x972560 | built | 16 |
| GetHorizontalScroll | 0x972630 | built | 3 |
| GetVerticalScroll | 0x972690 | built | 1 |
| GetHorizontalScrollRange | 0x9726f0 | built |  |
| GetVerticalScrollRange | 0x972750 | built | 6 |
| UpdateScrollChildRect | 0x9727b0 | built | 2 |

## 0xb2cee0: ScrollingMessageFrame methods, 48

traced 4, built 44, stub 0, missing 0, unchecked 0

| Name | Wow.exe | Status | Uses |
| --- | --- | --- | --- |
| SetFontObject | 0x972860 | built | 64 |
| GetFontObject | 0x9728c0 | built | 6 |
| SetFont | 0x972920 | built | 5 |
| GetFont | 0x972980 | built | 10 |
| SetTextColor | 0x9729e0 | traced | 271 |
| GetTextColor | 0x972a40 | built | 6 |
| SetShadowColor | 0x972aa0 | built |  |
| GetShadowColor | 0x972b00 | built |  |
| SetShadowOffset | 0x972b60 | built | 11 |
| GetShadowOffset | 0x972bc0 | built |  |
| SetSpacing | 0x972c20 | built | 1 |
| GetSpacing | 0x972c80 | built | 1 |
| SetJustifyH | 0x972ce0 | built | 12 |
| GetJustifyH | 0x972d40 | built |  |
| SetJustifyV | 0x972da0 | built |  |
| GetJustifyV | 0x972e00 | built |  |
| AddMessage | 0x972f20 | traced | 108 |
| GetMessageInfo | 0x973150 | traced | 2 |
| RemoveMessagesByAccessID | 0x973270 | traced | 2 |
| ScrollUp | 0x9732f0 | built | 5 |
| ScrollDown | 0x973330 | built | 5 |
| PageUp | 0x973370 | built | 1 |
| PageDown | 0x9733b0 | built | 1 |
| ScrollToTop | 0x9733f0 | built |  |
| ScrollToBottom | 0x973430 | built | 2 |
| SetScrollOffset | 0x973470 | built | 1 |
| AtTop | 0x9734d0 | built |  |
| AtBottom | 0x973530 | built | 1 |
| UpdateColorByID | 0x973590 | built | 4 |
| GetNumMessages | 0x973640 | built | 2 |
| GetNumLinesDisplayed | 0x9736a0 | built |  |
| GetCurrentScroll | 0x9736f0 | built |  |
| GetCurrentLine | 0x973750 | built |  |
| GetMaxLines | 0x9737a0 | built |  |
| SetMaxLines | 0x9737f0 | built | 1 |
| SetFading | 0x973880 | built |  |
| GetFading | 0x9738d0 | built |  |
| SetTimeVisible | 0x973930 | built |  |
| GetTimeVisible | 0x9739b0 | built |  |
| SetFadeDuration | 0x973a00 | built |  |
| GetFadeDuration | 0x973a80 | built |  |
| Clear | 0x973ad0 | built | 7 |
| SetInsertMode | 0x973b10 | built |  |
| GetInsertMode | 0x973bd0 | built |  |
| SetIndentedWordWrap | 0x972e60 | built |  |
| GetIndentedWordWrap | 0x972ec0 | built |  |
| SetHyperlinksEnabled | 0x973c40 | built | 3 |
| GetHyperlinksEnabled | 0x973ca0 | built |  |

## 0xb2d068: MessageFrame methods, 28

traced 2, built 26, stub 0, missing 0, unchecked 0

| Name | Wow.exe | Status | Uses |
| --- | --- | --- | --- |
| SetFontObject | 0x973d70 | built | 64 |
| GetFontObject | 0x973dd0 | built | 6 |
| SetFont | 0x973e30 | built | 5 |
| GetFont | 0x973ea0 | built | 10 |
| SetTextColor | 0x973f00 | traced | 271 |
| GetTextColor | 0x973f60 | built | 6 |
| SetShadowColor | 0x973fc0 | built |  |
| GetShadowColor | 0x974020 | built |  |
| SetShadowOffset | 0x974080 | built | 11 |
| GetShadowOffset | 0x9740e0 | built |  |
| SetSpacing | 0x974140 | built | 1 |
| GetSpacing | 0x9741a0 | built | 1 |
| SetJustifyH | 0x974200 | built | 12 |
| GetJustifyH | 0x974260 | built |  |
| SetJustifyV | 0x9742c0 | built |  |
| GetJustifyV | 0x974320 | built |  |
| SetInsertMode | 0x974380 | built |  |
| GetInsertMode | 0x974440 | built |  |
| SetIndentedWordWrap | 0x9744b0 | built |  |
| GetIndentedWordWrap | 0x974510 | built |  |
| SetFading | 0x974570 | built |  |
| GetFading | 0x9745c0 | built |  |
| SetTimeVisible | 0x974620 | built |  |
| GetTimeVisible | 0x9746a0 | built |  |
| SetFadeDuration | 0x9746f0 | built |  |
| GetFadeDuration | 0x974770 | built |  |
| AddMessage | 0x9747c0 | traced | 108 |
| Clear | 0x974890 | built | 7 |

## 0xb2d150: SimpleHTML methods, 23

traced 2, built 17, stub 0, missing 4, unchecked 0

| Name | Wow.exe | Status | Uses |
| --- | --- | --- | --- |
| SetFontObject | 0x974a10 | built | 64 |
| GetFontObject | 0x974a70 | built | 6 |
| SetFont | 0x974ad0 | built | 5 |
| GetFont | 0x974b30 | built | 10 |
| SetTextColor | 0x974b90 | traced | 271 |
| GetTextColor | 0x974bf0 | built | 6 |
| SetShadowColor | 0x974c50 | built |  |
| GetShadowColor | 0x974cb0 | built |  |
| SetShadowOffset | 0x974d10 | built | 11 |
| GetShadowOffset | 0x974d70 | built |  |
| SetSpacing | 0x974dd0 | built | 1 |
| GetSpacing | 0x974e30 | built | 1 |
| SetJustifyH | 0x974e90 | built | 12 |
| GetJustifyH | 0x974ef0 | built |  |
| SetJustifyV | 0x974f50 | built |  |
| GetJustifyV | 0x974fb0 | built |  |
| SetIndentedWordWrap | 0x975010 | missing |  |
| GetIndentedWordWrap | 0x975070 | missing |  |
| SetText | 0x9750d0 | traced | 1392 |
| SetHyperlinkFormat | 0x975120 | built |  |
| GetHyperlinkFormat | 0x9751a0 | built |  |
| SetHyperlinksEnabled | 0x9751e0 | missing | 3 |
| GetHyperlinksEnabled | 0x975240 | missing |  |

## 0xb2d210: EditBox methods, 58

traced 12, built 41, stub 0, missing 5, unchecked 0

| Name | Wow.exe | Status | Uses |
| --- | --- | --- | --- |
| SetFontObject | 0x975310 | built | 64 |
| GetFontObject | 0x975370 | built | 6 |
| SetFont | 0x9753d0 | built | 5 |
| GetFont | 0x975430 | built | 10 |
| SetTextColor | 0x975490 | traced | 271 |
| GetTextColor | 0x9754f0 | built | 6 |
| SetShadowColor | 0x975550 | built |  |
| GetShadowColor | 0x9755b0 | built |  |
| SetShadowOffset | 0x975610 | built | 11 |
| GetShadowOffset | 0x975670 | built |  |
| SetSpacing | 0x9756d0 | built | 1 |
| GetSpacing | 0x975730 | built | 1 |
| SetJustifyH | 0x975790 | built | 12 |
| GetJustifyH | 0x9757f0 | built |  |
| SetJustifyV | 0x975850 | built |  |
| GetJustifyV | 0x9758b0 | built |  |
| SetIndentedWordWrap | 0x975910 | missing |  |
| GetIndentedWordWrap | 0x975970 | missing |  |
| SetAutoFocus | 0x9759d0 | built |  |
| IsAutoFocus | 0x975a20 | built |  |
| SetCountInvisibleLetters | 0x975a80 | missing |  |
| IsCountInvisibleLetters | 0x975ad0 | missing |  |
| SetMultiLine | 0x975b30 | built |  |
| IsMultiLine | 0x975b80 | built |  |
| SetNumeric | 0x975be0 | built | 4 |
| IsNumeric | 0x975c30 | built |  |
| SetPassword | 0x975c90 | built |  |
| IsPassword | 0x975ce0 | built |  |
| SetBlinkSpeed | 0x975d40 | built |  |
| GetBlinkSpeed | 0x975dc0 | built |  |
| Insert | 0x975e10 | traced | 7 |
| SetText | 0x975e80 | traced | 1392 |
| GetText | 0x975f10 | built | 193 |
| SetNumber | 0x975f80 | built | 20 |
| GetNumber | 0x976010 | built | 25 |
| HighlightText | 0x976080 | built | 15 |
| AddHistoryLine | 0x976110 | traced | 6 |
| ClearHistory | 0x9761a0 | traced | 2 |
| SetTextInsets | 0x9761e0 | built | 4 |
| GetTextInsets | 0x976330 | built |  |
| SetFocus | 0x976410 | traced | 68 |
| ClearFocus | 0x976450 | built | 55 |
| HasFocus | 0x976490 | built | 5 |
| SetMaxBytes | 0x9764e0 | traced | 3 |
| GetMaxBytes | 0x976580 | traced |  |
| SetMaxLetters | 0x9765d0 | traced | 5 |
| GetMaxLetters | 0x976650 | built |  |
| GetNumLetters | 0x9766a0 | built | 1 |
| GetHistoryLines | 0x976720 | traced |  |
| SetHistoryLines | 0x976770 | traced |  |
| GetInputLanguage | 0x976800 | built | 1 |
| ToggleInputLanguage | 0x976850 | built | 1 |
| SetAltArrowKeyMode | 0x976890 | traced |  |
| GetAltArrowKeyMode | 0x9768e0 | built |  |
| IsInIMECompositionMode | 0x976940 | missing |  |
| SetCursorPosition | 0x9769a0 | built | 7 |
| GetCursorPosition | 0x976a20 | built | 1 |
| GetUTF8CursorPosition | 0x976a70 | built | 4 |

## 0xb2d3e4: CheckButton methods, 6

traced 1, built 5, stub 0, missing 0, unchecked 0

| Name | Wow.exe | Status | Uses |
| --- | --- | --- | --- |
| SetChecked | 0x976b40 | traced |  |
| GetChecked | 0x976b90 | built | 132 |
| GetCheckedTexture | 0x976bf0 | built | 8 |
| SetCheckedTexture | 0x976c70 | built | 6 |
| GetDisabledCheckedTexture | 0x976dd0 | built | 2 |
| SetDisabledCheckedTexture | 0x976e50 | built | 6 |

## 0xb2d418: Button methods, 34

traced 6, built 27, stub 0, missing 1, unchecked 0

| Name | Wow.exe | Status | Uses |
| --- | --- | --- | --- |
| Enable | 0x977090 | built |  |
| Disable | 0x977100 | built |  |
| IsEnabled | 0x977170 | built | 27 |
| GetButtonState | 0x9771d0 | built | 23 |
| SetButtonState | 0x977280 | built | 39 |
| SetNormalFontObject | 0x977340 | built | 17 |
| GetNormalFontObject | 0x977450 | built |  |
| SetDisabledFontObject | 0x9774c0 | built | 8 |
| GetDisabledFontObject | 0x9775d0 | built |  |
| SetHighlightFontObject | 0x977640 | built | 8 |
| GetHighlightFontObject | 0x977750 | built |  |
| SetFontString | 0x9777c0 | built |  |
| GetFontString | 0x9778e0 | built | 12 |
| SetText | 0x977960 | traced | 1392 |
| SetFormattedText | 0x9779b0 | traced | 161 |
| GetText | 0x977a10 | traced | 193 |
| SetNormalTexture | 0x977c70 | built | 52 |
| GetNormalTexture | 0x977c90 | built | 40 |
| SetPushedTexture | 0x977cb0 | built | 11 |
| GetPushedTexture | 0x977cd0 | built | 12 |
| SetDisabledTexture | 0x977cf0 | built | 3 |
| GetDisabledTexture | 0x977d10 | built | 1 |
| SetHighlightTexture | 0x977d30 | built | 7 |
| GetHighlightTexture | 0x977ee0 | built | 23 |
| SetPushedTextOffset | 0x977f60 | built |  |
| GetPushedTextOffset | 0x978040 | built |  |
| GetTextWidth | 0x9780d0 | built | 44 |
| GetTextHeight | 0x978150 | built | 4 |
| RegisterForClicks | 0x9781d0 | traced | 95 |
| Click | 0x978260 | built | 42 |
| LockHighlight | 0x9782e0 | traced | 68 |
| UnlockHighlight | 0x978320 | traced | 87 |
| GetMotionScriptsWhileDisabled | 0x978360 | missing |  |
| SetMotionScriptsWhileDisabled | 0x9783b0 | built |  |

## 0xb2d928: globals, 23

traced 3, built 3, stub 3, missing 14, unchecked 0

| Name | Wow.exe | Status | Uses |
| --- | --- | --- | --- |
| PlaySound | 0x9858b0 | traced | 495 |
| PlayMusic | 0x985950 | traced |  |
| PlaySoundFile | 0x9859b0 | traced | 1 |
| StopMusic | 0x985a10 | built |  |
| Sound_GameSystem_GetNumInputDrivers | 0x985bb0 | missing |  |
| Sound_GameSystem_GetInputDriverNameByIndex | 0x985be0 | missing |  |
| Sound_GameSystem_GetNumOutputDrivers | 0x985c70 | built | 1 |
| Sound_GameSystem_GetOutputDriverNameByIndex | 0x985ca0 | stub | 3 |
| Sound_GameSystem_RestartSoundSystem | 0x985d30 | missing | 1 |
| Sound_ChatSystem_GetNumInputDrivers | 0x985a20 | stub | 1 |
| Sound_ChatSystem_GetInputDriverNameByIndex | 0x985a50 | missing | 1 |
| Sound_ChatSystem_GetNumOutputDrivers | 0x985ae0 | stub | 1 |
| Sound_ChatSystem_GetOutputDriverNameByIndex | 0x985b10 | missing | 1 |
| VoiceChat_StartCapture | 0x985ef0 | missing |  |
| VoiceChat_StopCapture | 0x985d50 | missing |  |
| VoiceChat_RecordLoopbackSound | 0x985d60 | missing | 1 |
| VoiceChat_StopRecordingLoopbackSound | 0x985dd0 | missing | 2 |
| VoiceChat_PlayLoopbackSound | 0x985de0 | missing | 1 |
| VoiceChat_StopPlayingLoopbackSound | 0x985df0 | built | 1 |
| VoiceChat_IsRecordingLoopbackSound | 0x985e00 | missing | 2 |
| VoiceChat_IsPlayingLoopbackSound | 0x985e30 | missing | 1 |
| VoiceChat_GetCurrentMicrophoneSignalLevel | 0x985e60 | missing | 1 |
| VoiceChat_ActivatePrimaryCaptureCallback | 0x985e90 | missing |  |
