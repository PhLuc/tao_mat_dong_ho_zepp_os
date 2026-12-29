@echo off
rem Chi dung chu khong dau trong tep nay: cmd doc sai tep .bat co ky tu UTF-8.
cd /d "%~dp0"
title Tao ma QR mat dong ho
if not exist "trang-tao-qr\may-chu.cjs" goto thieu
if exist "node_modules\@zeppos\zeus-cli\bin\main.js" goto du
if not exist "chuong-trinh\thu-vien.tar.gz" goto cainpm
echo Lan dau mo: dang chuan bi, co the mat vai phut. Dung dong cua so nay...
if exist "chuong-trinh\tam" rmdir /s /q "chuong-trinh\tam"
mkdir "chuong-trinh\tam"
"%SystemRoot%\System32\tar.exe" -xzf "chuong-trinh\thu-vien.tar.gz" -C "chuong-trinh\tam" || goto hong
move "chuong-trinh\tam\node_modules" "node_modules" >nul || goto hong
rmdir /s /q "chuong-trinh\tam"
goto du

:cainpm
if not exist "package.json" goto thieu
where npm >nul 2>nul || goto thieunode
echo Lan dau mo: dang tai thu vien, co the mat vai phut. Dung dong cua so nay...
call npm install --ignore-scripts --no-audit --no-fund || goto hong

:du
set "CHAY=%~dp0chuong-trinh\node.exe"
if exist "%CHAY%" goto mo
set "CHAY=node"
where node >nul 2>nul || goto thieunode
:mo
"%CHAY%" trang-tao-qr\may-chu.cjs
if errorlevel 1 pause
exit /b

:thieunode
echo.
echo  May nay chua cai Node.js. Tai tai https://nodejs.org roi mo lai.
echo.
pause
exit /b 1

:thieu
echo.
echo  THIEU TEP: khong chay duoc neu chi co moi tep .bat nay.
echo.
echo  - Neu dang mo tu ben trong file nen: bam chuot phai file nen, chon "Extract All",
echo    roi mo lai trong thu muc vua giai nen.
echo  - Neu duoc gui rieng tep .bat: hay xin ca thu muc hoac file nen day du.
echo.
pause
exit /b 1

:hong
echo.
echo  Khong chuan bi duoc chuong trinh. Kiem tra mang va cho trong (can khoang 500 MB),
echo  hoac chep thu muc ra cho khac, vi du D:\ hoac Desktop, roi mo lai.
echo.
pause
exit /b 1
