# Flyer cu cod QR — ALEXNATCONS

Codul QR de pe flyer duce la pagina **https://alexnatcons.md/qr/** (adresa nu se mai schimbă după tipar).
Pagina afișează imaginea de design, cu trei zone pe care se apasă: **telefon**, **site** și **omul de zăpadă (hartă)**.

## Link codat în QR
```
https://alexnatcons.md/qr/?utm_source=flyer&utm_medium=print&utm_campaign=flyer
```
Parametrii `utm_*` nu schimbă pagina; servesc doar la numărarea vizitelor din flyer în statistici.
Codul e **static** (nu depinde de niciun serviciu extern și nu expiră).

## Fișiere
| Fișier | Pentru ce |
|---|---|
| `qr-alexnatcons.svg` | **Tipar** (vectorial). Folosește-l în designul flyerului. |
| `qr-alexnatcons.png` | 2000×2000 px, pentru previzualizări / Word / Canva |
| `qr-alexnatcons-print.pdf` | vectorial, pagină 50×50 mm, pentru programe de tipar |
| `generate_qr.py` | regenerează codurile de mai sus |
| `prepare_design.py` | pregătește imaginea din `qr-assets/source/qr-design.png` (WebP + JPG) și scrie fișierul `.vcf` |
| `source/qr-design.png` | imaginea originală de design (9:16) |
| `tests/` | capturile de ecran și testele automate |

Detalii QR: versiunea 8 (49×49 module), corecție de erori **H**, logo în centru (16% din lățimea codului, pe pătrat alb de 19%),
module gri carbon foarte închis (`#161a1e`) pe alb, margine albă de 4 module. Verificat cu două decodoare independente (OpenCV și jsQR).

## Mărime pe flyer
- **Minim 2,5 × 2,5 cm** (fără marginea albă). Marginea albă se adaugă în plus: cel puțin 4 module (~2–3 mm).
- Pe **A5**: recomandat **3–3,5 cm**.
- Păstrează contrastul: pe fundal alb sau foarte deschis, fără text sau desene peste cod. Nu-l întinde pe o parte (rămâne pătrat).
- Codul e destul de „dens” (link lung), de aceea nu coborî sub 2,5 cm.

## Cum se regenerează
```bash
pip install qrcode pillow reportlab
python3 qr-assets/generate_qr.py      # QR: svg + png + pdf
python3 qr-assets/prepare_design.py   # imaginea paginii /qr/ + qr/alexnatconstruct.vcf
```
Dacă se schimbă linkul sau culoarea, editează constantele de la începutul `generate_qr.py` (`URL`, `DARK`).
**Atenție:** dacă schimbi linkul, flyerele deja tipărite rămân cu cel vechi.

## Ce face fiecare zonă
1. **Sună acum / +373 60 621 387** → fereastră de jos: „📞 Sună acum” (`tel:+37360621387`) și „👤 Salvează în contacte”
   (fișierul `qr/alexnatconstruct.vcf`, contact „Alexnatconstruct”). Un browser nu poate salva singur un contact:
   se deschide aplicația de contacte cu datele completate, iar omul apasă doar „Salvează”. Fără JavaScript, zona rămâne un link simplu `tel:`.
2. **Vizitează site-ul** (și textul „alexnatcons.md”) → `https://alexnatcons.md/` (link normal; „Înapoi” revine la `/qr/`).
3. **Omul de zăpadă** (și balonul „📍 Vezi pe hartă”) → fișa firmei „Alexnatcons SRL” din Google Maps (str. Burebista 20, Ungheni), în același tab. Link: `https://www.google.com/maps?cid=6761831400739297572` (identificatorul `cid` vine din linkul Google al firmei: `0x5dd6d9d55025d924`).
   Pinul Google Maps de pe cască e intenționat.

## Limita de 10 deschideri — pe telefon/browser, NU globală
Toate flyerele au același cod QR, iar un site static nu poate recunoaște o persoană. De aceea limita se ține pe fiecare telefon:
- fiecare **scanare** (deschidere într-un tab nou) a `/qr/` crește un contor `alx_qr_count`, păstrat în `localStorage` și într-un cookie (365 zile, `path=/qr/`); se ia valoarea mai mare dintre cele două;
- **deschiderile 1–10 arată pagina**; **de la a 11-a**, pagina redirecționează imediat la `https://alexnatcons.md/`, fără să se mai vadă;
- o **reîncărcare** sau revenirea în același tab **nu** se numără (se ține minte în `sessionStorage`); un tab nou se numără. Dacă telefonul reutilizează același tab pentru fiecare scanare, scanările nu se vor număra toate: limita devine mai îngăduitoare, niciodată mai strictă;
- marcajul vechi `alx_qr_used` (prima versiune, cu blocare după prima deschidere) nu mai contează și se șterge singur;
- butoanele de pe pagină (telefon, site, hartă) **nu** blochează nimic: contează doar numărul de deschideri;
- **în mod privat/incognito, după ștergerea datelor de navigare, într-un alt browser sau pe un alt telefon, contorul pornește de la zero**;
- dacă stocarea e blocată, pagina se afișează întotdeauna.
- Pentru altă limită: schimbă `MAX = 10` în scriptul din `<head>` al `qr/index.html`.
- Pentru teste: **`https://alexnatcons.md/qr/?reset=1`** șterge contorul și afișează pagina (nu se numără ca scanare).

## Găzduire (important)
Site-ul rulează pe **GitHub Pages** (site static). GitHub Pages **nu citește `.htaccess`** și nu permite antete proprii,
deci tipul `text/vcard; charset=utf-8` nu poate fi setat din server. Soluția din cod: pagina pregătește din timp o copie a fișierului
`.vcf` cu tipul corect (Blob) și descărcarea „Salvează în contacte” o folosește. Linkul direct `/qr/alexnatconstruct.vcf` rămâne ca rezervă.
Tipul trimis de GitHub Pages pentru `.vcf` se verifică după publicare: `curl -sI https://alexnatcons.md/qr/alexnatconstruct.vcf | grep -i content-type`.

## Pagina /qr/ în site
`qr/index.html`, `qr/qr.css`, `qr/qr.js`, `qr/alexnatconstruct.vcf`; imaginile în `assets/qr/`.
Pagina are `noindex`, nu e în meniu, nu e în `sitemap.xml`, nu încarcă nimic extern.

## Teste manuale pe telefon (după publicare)
1. **iPhone, camera nativă**: scanează → apare bannerul cu linkul → se deschide pagina, imaginea întreagă, fără benzi goale.
2. **Android, camera**: la fel. 3. **Google Lens** (Android/iPhone): la fel.
4. **Sună acum** → fereastra de jos → „📞 Sună acum” formează numărul +373 60 621 387.
5. **Salvează în contacte** → se deschide contactul **„Alexnatconstruct”** (verifică numele, telefonul, firma ALEXNATCONS SRL, adresa, site-ul, logo-ul) → „Salvează”.
6. **Omul de zăpadă** (apasă pe cască, pe corp, pe lopată) → Google Maps (aplicația, dacă e instalată) la adresa firmei.
7. **Vizitează site-ul** → prima pagină a site-ului; „Înapoi” revine la `/qr/`.
8. Începe de la zero cu `…/qr/?reset=1`, apoi scanează de 10 ori: primele 10 arată pagina, **a 11-a duce direct la site**.
9. Repetă în modul privat (contorul nu se păstrează între sesiuni private).
