JEDZONKO NA WŁASNEJ STRONIE (GitHub Pages + Supabase)
======================================================
To ta sama aplikacja co w Claude, ale działa pod Twoim własnym adresem, a logowanie
wygląda jak w MoveU: wpisujesz e-mail, dostajesz 6-cyfrowy kod, wpisujesz kod.
Wejść mogą tylko osoby, które dodasz do listy zaproszonych.

Co jest w paczce:
  index.html, shim.js, sw.js, manifest.webmanifest, icon-*.png  - sama aplikacja
  respo-przepisy.txt, thumbs.json                               - przepisy i miniaturki
  config.js                                                     - TU wpiszesz 3 wartości
  supabase-setup.sql                                            - gotowa baza danych
Wszystkie pliki mają trafić na GitHub do jednego folderu (bez podfolderów).

------------------------------------------------------------------
CZĘŚĆ 1. SUPABASE (baza i logowanie) - ok. 10 minut
------------------------------------------------------------------
1. Wejdź na supabase.com, kliknij Start your project i załóż konto (może być przez GitHub).
2. New project: wpisz nazwę (np. jedzonko), wymyśl hasło do bazy (zapisz je, ale nie będzie
   potrzebne w aplikacji), region wybierz Frankfurt (Central EU). Kliknij Create. Poczekaj 1-2 minuty.
3. Szablon e-maila z kodem (WAŻNE, bez tego dostaniesz link zamiast kodu):
   Authentication > Emails (lub Email Templates) > szablon "Magic Link" oraz "Confirm sign up".
   W obu zastąp treść np. tym:
       <h2>Kod logowania do Jedzonka</h2><p>Twój kod: <b>{{ .Token }}</b></p>
   Zapisz (Save) oba szablony.
4. Baza danych: otwórz plik supabase-setup.sql w Notatniku. Znajdź w nim napis
   ZMIEN_NA_TWOJ_EMAIL (w funkcji owner_email) i wpisz swój adres e-mail małymi literami.
   Zapisz plik. W Supabase wejdź w SQL Editor > New query, wklej CAŁĄ zawartość pliku
   i kliknij Run. Powinno być "Success".
5. Klucze: Project Settings > API (lub Data API / API Keys). Skopiuj:
     - Project URL (adres zaczynający się od https://...supabase.co)
     - klucz "anon public" (publiczny; w nowym panelu może się nazywać "publishable")
   NIGDY nie kopiuj i nie wklejaj nigdzie klucza "service_role" / "secret". Daje pełną władzę nad bazą.
6. Otwórz plik config.js w Notatniku i wpisz: Project URL, klucz anon i swój e-mail
   (ten sam co w kroku 4). Zapisz.

------------------------------------------------------------------
CZĘŚĆ 2. GITHUB (hosting strony) - ok. 10 minut
------------------------------------------------------------------
1. Wejdź na github.com i załóż konto (jeśli nie masz).
2. New repository: nazwa np. jedzonko, ustaw Public (GitHub Pages w darmowym planie
   wymaga publicznego repo; Twoje dane są w Supabase, nie w repo). Kliknij Create repository.
3. Na stronie repozytorium wybierz "uploading an existing file" i przeciągnij WSZYSTKIE pliki
   z tej paczki (po rozpakowaniu ZIP-a), razem z już uzupełnionym config.js. Kliknij Commit changes.
   (W paczce jest mniej niż 15 plików, więc limit GitHuba nie przeszkadza.)
4. Settings > Pages > Source: Deploy from a branch > Branch: main, folder: / (root) > Save.
5. Po 1-2 minutach u góry strony Pages pojawi się adres, np.
   https://TWOJA-NAZWA.github.io/jedzonko/  - to jest Twoja aplikacja.
   Ten adres wpisz w Supabase: Authentication > URL Configuration > Site URL (zapisz).

------------------------------------------------------------------
CZĘŚĆ 3. PIERWSZE LOGOWANIE I ZAPROSZENIA
------------------------------------------------------------------
- Otwórz adres aplikacji, wpisz swój e-mail (ten z config.js i SQL), kliknij "Wyślij kod
  logowania", wpisz kod z maila (sprawdź Spam). Jesteś właścicielem: masz zakładkę Podopieczni.
- Zaproszenie kogoś (np. Martyny): Supabase > Table Editor > allowed_emails > Insert row,
  wpisz jej adres małymi literami > Save. Potem wysyłasz jej adres aplikacji.
  Osoba spoza listy zobaczy komunikat, że nie ma dostępu.
- Skrót na telefonie: w aplikacji, Ustawienia > Skrót na ekranie telefonu (są tam kroki).

------------------------------------------------------------------
Uwagi i ograniczenia
------------------------------------------------------------------
- Darmowy Supabase wysyła tylko kilka maili z kodem na godzinę (limit całego projektu).
  Przy zaproszeniu kilku osób jednego dnia może pojawić się "Za dużo prób". Wtedy odczekaj
  godzinę albo podłącz własny serwer pocztowy (Project Settings > Authentication > SMTP;
  np. darmowy plan Resend lub Brevo). Przy 2-3 osobach zwykle wystarcza domyślne ustawienie.
- Darmowy projekt Supabase po tygodniu bez żadnej aktywności jest usypiany; wejście do panelu
  Supabase i kliknięcie Restore go budzi. Przy codziennym użyciu to się nie zdarza.
- Dane NIE przenoszą się same z wersji w Claude. Przeniesienie: w starej aplikacji
  Ustawienia > Zapisz kopię do pliku; w nowej, po zalogowaniu, Wczytaj kopię.
- Przycisk "Podrzuć pomysł" (pomysły od asystenta AI) działa tylko w wersji w Claude, tu jest ukryty.
- Wylogowanie: Ustawienia > Wyloguj.
- Po zmianie plików na GitHubie odśwież aplikację dwa razy (albo zamknij i otwórz).
