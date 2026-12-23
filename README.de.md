[Русский](README.md) · [English](README.en.md) · **Deutsch**

# Hitachi MAC-14 und MAC-12D

Firmware-Dumps der Steuergeräte Hitachi MAC-14 und MAC-12D und ihre kommentierten Disassembler-Listings.

| Datei | Steuergerät | Motor | EPROM | SHA-256 |
|---|---|---|---|---|
| `src/MAC-14.BIN` | MAC-14, 447905383L | MC (1988–1991) | MBM27128, 16 KB, $C000–$FFFF | `a229f12c5f0fadd0214c420c67368cab571f0e1736263b6ccc484de028713d29` |
| `src/MAC-12D.BIN` | MAC-12D, 857905383 | 1B/2B (1988–1990) | MBM2764, 8 KB, $E000–$FFFF | `407089b4111323564130cfe3333cd1fb94f1ae7f2ad20de5ac04ee586765375e` |

Beide Steuergeräte verwenden den Prozessor HD63B03XP.

## Herkunft der Dumps

Beide EPROMs sind original aus den Steuergeräten und wurden mit einem XGecu T48 in Xgpro ausgelesen.

![EPROMs MAC-12D und MAC-14](img/eproms.jpg)

| Steuergerät | Aufkleber | Baustein | Datumscode |
|---|---|---|---|
| MAC-12D | MAC-12 D | Fujitsu 2764-30-X GT | 8745 (1987, KW 45) |
| MAC-14 | MAC-14 G1 | Fujitsu 27128-23-X GT | 8815 (1988, KW 15) |

## Inhalt

- `docs/asm/de/MAC-14.lst` — Listing des MAC-14 mit deutschen Kommentaren.
- `docs/asm/de/MAC-14.notes` — Annotationsdatei, aus der das deutsche Listing erzeugt wird.
- `docs/asm/*.lst`, `docs/asm/*.notes` — Listings und Annotationen auf Russisch, auch für das MAC-12D. Das Format der Annotationen ist in `docs/asm/NOTES_FORMAT.md` beschrieben (Russisch).
- `src/*_pinout.md` — Pinbelegungen der Steuergeräte, des Prozessors und der EPROMs (Russisch).
- `tools/lst6303.py` — Disassembler für den HD6303.
- `tools/match6303.py` — sucht gleiche Codeabschnitte in zwei Firmware-Abbildern.

Erzeugen des deutschen Listings:

```
python3 -I tools/lst6303.py src/MAC-14.BIN docs/asm/de/MAC-14.notes --lang=de > docs/asm/de/MAC-14.lst
```

`--cov` zeigt, wie viel des Codes kommentiert ist, `--todo` listet die nicht kommentierten Abschnitte.

## Hinweise

Vermutungen sind in den Kommentaren mit `[Vermutung]` gekennzeichnet, Unbekanntes mit `[?]`. Der Tick des MAC-14 wurde am Fahrzeug
gemessen und beträgt 10,0–10,4 ms. Der Drehzahlmaßstab (≈ 25,3 U/min pro Einheit, beim MAC-12D ≈ 25,5) wurde am Fahrzeug
durch Messung der Schwellen des Ventils N115 bestätigt.
Auch die Einheit der Zündkennfelder (1° pro Einheit) ist aus dem Code abgeleitet. Dass ein größerer Wert einen späteren
Zündzeitpunkt bedeutet, folgt aus dem Code: die Klopfrücknahme wird zum Winkel addiert. Mit der Stroboskoplampe ist das nicht geprüft. Der Typ des externen Bausteins an $0100/$0101 ist unbekannt.

Die englischen und deutschen Kommentare sind aus dem russischen Original übersetzt; maßgeblich sind die russischen Dateien.

## Lizenzen

`tools/` — MIT, Listings und Annotationen — CC BY 4.0. Für die Firmware-Dateien gelten diese Lizenzen nicht.
