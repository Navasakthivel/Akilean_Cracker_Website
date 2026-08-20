const products = [
    // 1. ONE SOUND CRACKERS
    { id: 1, serialNo: 1, categoryId: "one-sound", categoryName: "ONE SOUND CRACKERS", name: "3\" Kur uvi", unit: "1 Pkd", originalPrice: 55, image: "assets/products/cat_one_sound.jpg" },
    { id: 2, serialNo: 2, categoryId: "one-sound", categoryName: "ONE SOUND CRACKERS", name: "3 1/2 Lakshmi", unit: "1 Pkd", originalPrice: 80, image: "assets/products/cat_one_sound.jpg" },
    { id: 3, serialNo: 3, categoryId: "one-sound", categoryName: "ONE SOUND CRACKERS", name: "4\" Lakshmi", unit: "1 Pkd", originalPrice: 100, image: "assets/products/cat_one_sound.jpg" },
    { id: 4, serialNo: 4, categoryId: "one-sound", categoryName: "ONE SOUND CRACKERS", name: "4\" Lakshmi deluxe", unit: "1 Pkd", originalPrice: 150, image: "assets/products/cat_one_sound.jpg" },
    { id: 5, serialNo: 5, categoryId: "one-sound", categoryName: "ONE SOUND CRACKERS", name: "4\" Gold Lakshmi", unit: "1 Pkd", originalPrice: 145, image: "assets/products/cat_one_sound.jpg" },
    { id: 6, serialNo: 6, categoryId: "one-sound", categoryName: "ONE SOUND CRACKERS", name: "5\" Lion", unit: "1 Pkd", originalPrice: 220, image: "assets/products/cat_one_sound.jpg" },
    { id: 7, serialNo: 7, categoryId: "one-sound", categoryName: "ONE SOUND CRACKERS", name: "6\" Elephant", unit: "1 Pkd", originalPrice: 275, image: "assets/products/cat_one_sound.jpg" },

    // 2. CHORSA AND DELUXE CRACKERS
    { id: 8, serialNo: 8, categoryId: "chorsa-deluxe", categoryName: "CHORSA AND DELUXE CRACKERS", name: "28 chorsa", unit: "1 Pkd", originalPrice: 100, image: "assets/products/cat_one_sound.jpg" },
    { id: 9, serialNo: 9, categoryId: "chorsa-deluxe", categoryName: "CHORSA AND DELUXE CRACKERS", name: "28 Dix", unit: "1 Pkd", originalPrice: 280, image: "assets/products/cat_one_sound.jpg" },
    { id: 10, serialNo: 10, categoryId: "chorsa-deluxe", categoryName: "CHORSA AND DELUXE CRACKERS", name: "100 Dix", unit: "1 Box", originalPrice: 295, image: "assets/products/cat_one_sound.jpg" },

    // 3. WALA CRACKERS
    { id: 11, serialNo: 11, categoryId: "wala", categoryName: "WALA CRACKERS", name: "100 wala", unit: "1 Box", originalPrice: 200, image: "assets/products/cat_wala.jpg" },
    { id: 12, serialNo: 12, categoryId: "wala", categoryName: "WALA CRACKERS", name: "200 wala", unit: "1 Box", originalPrice: 375, image: "assets/products/cat_wala.jpg" },
    { id: 13, serialNo: 13, categoryId: "wala", categoryName: "WALA CRACKERS", name: "1000 wala", unit: "1 Box", originalPrice: 900, image: "assets/products/cat_wala.jpg" },
    { id: 14, serialNo: 14, categoryId: "wala", categoryName: "WALA CRACKERS", name: "2000 wala", unit: "1 Box", originalPrice: 1800, image: "assets/products/cat_wala.jpg" },
    { id: 15, serialNo: 15, categoryId: "wala", categoryName: "WALA CRACKERS", name: "5000 wala", unit: "1 Box", originalPrice: 4500, image: "assets/products/cat_wala.jpg" },
    { id: 16, serialNo: 16, categoryId: "wala", categoryName: "WALA CRACKERS", name: "10,000 wala", unit: "1 Box", originalPrice: 9000, image: "assets/products/cat_wala.jpg" },

    // 4. BIJILI CRACKERS
    { id: 17, serialNo: 17, categoryId: "bijili", categoryName: "BIJILI CRACKERS", name: "Red gold Bijili (50)", unit: "1 Box", originalPrice: 125, image: "assets/products/cat_one_sound.jpg" },
    { id: 18, serialNo: 18, categoryId: "bijili", categoryName: "BIJILI CRACKERS", name: "Red gold Bijili (100)", unit: "1 Box", originalPrice: 250, image: "assets/products/cat_one_sound.jpg" },

    // 5. BOMB CRACKERS
    { id: 19, serialNo: 19, categoryId: "bomb", categoryName: "BOMB CRACKERS", name: "King of King", unit: "1 Box", originalPrice: 450, image: "assets/products/cat_bomb.jpg" },
    { id: 20, serialNo: 20, categoryId: "bomb", categoryName: "BOMB CRACKERS", name: "Classic bomb", unit: "1 Box", originalPrice: 550, image: "assets/products/cat_bomb.jpg" },
    { id: 21, serialNo: 21, categoryId: "bomb", categoryName: "BOMB CRACKERS", name: "Agni bomb", unit: "1 Box", originalPrice: 900, image: "assets/products/cat_bomb.jpg" },
    { id: 22, serialNo: 22, categoryId: "bomb", categoryName: "BOMB CRACKERS", name: "Digital bomb", unit: "1 Box", originalPrice: 1075, image: "assets/products/cat_bomb.jpg" },
    { id: 23, serialNo: 23, categoryId: "bomb", categoryName: "BOMB CRACKERS", name: "King of rider bomb", unit: "1 Box", originalPrice: 1250, image: "assets/products/cat_bomb.jpg" },
    { id: 24, serialNo: 24, categoryId: "bomb", categoryName: "BOMB CRACKERS", name: "Thriller bomb", unit: "1 Box", originalPrice: 1450, image: "assets/products/cat_bomb.jpg" },

    // 6. PAPER BOMB
    { id: 25, serialNo: 25, categoryId: "paper-bomb", categoryName: "PAPER BOMB", name: "1/4kg Paper bomb", unit: "1 Box", originalPrice: 275, image: "assets/products/cat_bomb.jpg" },
    { id: 26, serialNo: 26, categoryId: "paper-bomb", categoryName: "PAPER BOMB", name: "1/2kg Paper bomb", unit: "1 Box", originalPrice: 550, image: "assets/products/cat_bomb.jpg" },
    { id: 27, serialNo: 27, categoryId: "paper-bomb", categoryName: "PAPER BOMB", name: "1 kg Paper bomb", unit: "1 Box", originalPrice: 1100, image: "assets/products/cat_bomb.jpg" },
    { id: 28, serialNo: 28, categoryId: "paper-bomb", categoryName: "PAPER BOMB", name: "2 kg Paper bomb", unit: "1 Box", originalPrice: 2100, image: "assets/products/cat_bomb.jpg" },
    { id: 29, serialNo: 29, categoryId: "paper-bomb", categoryName: "PAPER BOMB", name: "1/4 kg colour Paper bomb", unit: "1 Box", originalPrice: 375, image: "assets/products/cat_bomb.jpg" },
    { id: 30, serialNo: 30, categoryId: "paper-bomb", categoryName: "PAPER BOMB", name: "10(pcs)Paper bomb", unit: "1 Box", originalPrice: 1750, image: "assets/products/cat_bomb.jpg" },

    // 7. FLOWER POTS
    { id: 31, serialNo: 31, categoryId: "flower-pots", categoryName: "FLOWER POTS", name: "Flower pots big", unit: "1 Box", originalPrice: 360, image: "assets/products/cat_flower_pots.jpg" },
    { id: 32, serialNo: 32, categoryId: "flower-pots", categoryName: "FLOWER POTS", name: "Flower pots spl", unit: "1 Box", originalPrice: 480, image: "assets/products/cat_flower_pots.jpg" },
    { id: 33, serialNo: 33, categoryId: "flower-pots", categoryName: "FLOWER POTS", name: "Flower pots Ashoka", unit: "1 Box", originalPrice: 600, image: "assets/products/cat_flower_pots.jpg" },
    { id: 34, serialNo: 34, categoryId: "flower-pots", categoryName: "FLOWER POTS", name: "Colour koti", unit: "1 Box", originalPrice: 1050, image: "assets/products/cat_flower_pots.jpg" },
    { id: 35, serialNo: 35, categoryId: "flower-pots", categoryName: "FLOWER POTS", name: "Colour koti(Dlx)", unit: "1 Box", originalPrice: 1500, image: "assets/products/cat_flower_pots.jpg" },
    { id: 36, serialNo: 36, categoryId: "flower-pots", categoryName: "FLOWER POTS", name: "Flower pots(Dlx) 5 pcs", unit: "1 Box", originalPrice: 800, image: "assets/products/cat_flower_pots.jpg" },
    { id: 37, serialNo: 37, categoryId: "flower-pots", categoryName: "FLOWER POTS", name: "Flower pots super (Dlx) 2 (pcs)", unit: "1 Box", originalPrice: 550, image: "assets/products/cat_flower_pots.jpg" },

    // 8. GROUND CHAKKERS
    { id: 38, serialNo: 38, categoryId: "ground-chakkers", categoryName: "GROUND CHAKKERS", name: "Chakkar big", unit: "1 Box", originalPrice: 220, image: "assets/products/cat_ground_chakkars.jpg" },
    { id: 39, serialNo: 39, categoryId: "ground-chakkers", categoryName: "GROUND CHAKKERS", name: "Chakkar spl", unit: "1 Box", originalPrice: 450, image: "assets/products/cat_ground_chakkars.jpg" },
    { id: 40, serialNo: 40, categoryId: "ground-chakkers", categoryName: "GROUND CHAKKERS", name: "spinner Dlx", unit: "1 Box", originalPrice: 900, image: "assets/products/cat_ground_chakkars.jpg" },
    { id: 41, serialNo: 41, categoryId: "ground-chakkers", categoryName: "GROUND CHAKKERS", name: "Spinner Asoka", unit: "1 Box", originalPrice: 475, image: "assets/products/cat_ground_chakkars.jpg" },
    { id: 42, serialNo: 42, categoryId: "ground-chakkers", categoryName: "GROUND CHAKKERS", name: "Wire Chakkar", unit: "1 Box", originalPrice: 950, image: "assets/products/cat_ground_chakkars.jpg" },
    { id: 43, serialNo: 43, categoryId: "ground-chakkers", categoryName: "GROUND CHAKKERS", name: "Whistling Chakkar", unit: "1 Box", originalPrice: 700, image: "assets/products/cat_ground_chakkars.jpg" },
    { id: 44, serialNo: 44, categoryId: "ground-chakkers", categoryName: "GROUND CHAKKERS", name: "Crack Jack Chakkars", unit: "1 Box", originalPrice: 1250, image: "assets/products/cat_ground_chakkars.jpg" },

    // 9. TWINKLING STARS
    { id: 45, serialNo: 45, categoryId: "twinkling-stars", categoryName: "TWINKLING STARS", name: "1 dt Twinkling Stars", unit: "1 Box", originalPrice: 150, image: "assets/products/cat_sparklers.jpg" },
    { id: 46, serialNo: 46, categoryId: "twinkling-stars", categoryName: "TWINKLING STARS", name: "2 dt Twinkling Stars", unit: "1 Box", originalPrice: 325, image: "assets/products/cat_sparklers.jpg" },

    // 10. NIGHT FOUNTAINS
    { id: 47, serialNo: 47, categoryId: "night-fountains", categoryName: "NIGHT FOUNTAINS", name: "Tinny Toy", unit: "1 Box", originalPrice: 115, image: "assets/products/cat_night_fountains.jpg" },
    { id: 48, serialNo: 48, categoryId: "night-fountains", categoryName: "NIGHT FOUNTAINS", name: "Kurkur", unit: "1 Box", originalPrice: 300, image: "assets/products/cat_night_fountains.jpg" },
    { id: 49, serialNo: 49, categoryId: "night-fountains", categoryName: "NIGHT FOUNTAINS", name: "Slluer drops", unit: "1 Box", originalPrice: 450, image: "assets/products/cat_night_fountains.jpg" },
    { id: 50, serialNo: 50, categoryId: "night-fountains", categoryName: "NIGHT FOUNTAINS", name: "5 in 1 shower", unit: "1 Box", originalPrice: 450, image: "assets/products/cat_night_fountains.jpg" },
    { id: 51, serialNo: 51, categoryId: "night-fountains", categoryName: "NIGHT FOUNTAINS", name: "Fun feather", unit: "1 Box", originalPrice: 475, image: "assets/products/cat_night_fountains.jpg" },
    { id: 52, serialNo: 52, categoryId: "night-fountains", categoryName: "NIGHT FOUNTAINS", name: "photo flash", unit: "1 Box", originalPrice: 300, image: "assets/products/cat_night_fountains.jpg" },
    { id: 53, serialNo: 53, categoryId: "night-fountains", categoryName: "NIGHT FOUNTAINS", name: "Butterfly", unit: "1 Box", originalPrice: 350, image: "assets/products/cat_night_fountains.jpg" },
    { id: 54, serialNo: 54, categoryId: "night-fountains", categoryName: "NIGHT FOUNTAINS", name: "Bambaram", unit: "1 Box", originalPrice: 525, image: "assets/products/cat_night_fountains.jpg" },
    { id: 55, serialNo: 55, categoryId: "night-fountains", categoryName: "NIGHT FOUNTAINS", name: "Helicopter", unit: "1 Box", originalPrice: 400, image: "assets/products/cat_night_fountains.jpg" },
    { id: 56, serialNo: 56, categoryId: "night-fountains", categoryName: "NIGHT FOUNTAINS", name: "Race Wheel", unit: "1 Box", originalPrice: 675, image: "assets/products/cat_night_fountains.jpg" },

    // 11. NIGHT (SPL)
    { id: 57, serialNo: 57, categoryId: "night-spl", categoryName: "NIGHT (SPL)", name: "Low Dose", unit: "1 Box", originalPrice: 600, image: "assets/products/cat_night_fountains.jpg" },
    { id: 58, serialNo: 58, categoryId: "night-spl", categoryName: "NIGHT (SPL)", name: "Peacock Feather", unit: "1 Box", originalPrice: 575, image: "assets/products/cat_night_fountains.jpg" },
    { id: 59, serialNo: 59, categoryId: "night-spl", categoryName: "NIGHT (SPL)", name: "Mega power Peacock", unit: "1 Box", originalPrice: 1900, image: "assets/products/cat_night_fountains.jpg" },
    { id: 60, serialNo: 60, categoryId: "night-spl", categoryName: "NIGHT (SPL)", name: "Madhurai Malli 3(pcs)", unit: "1 Box", originalPrice: 1250, image: "assets/products/cat_night_fountains.jpg" },
    { id: 61, serialNo: 61, categoryId: "night-spl", categoryName: "NIGHT (SPL)", name: "Tin Multi Colour", unit: "1 Box", originalPrice: 450, image: "assets/products/cat_night_fountains.jpg" },
    { id: 62, serialNo: 62, categoryId: "night-spl", categoryName: "NIGHT (SPL)", name: "Ather White crackling(2pcs)", unit: "1 Box", originalPrice: 1025, image: "assets/products/cat_night_fountains.jpg" },
    { id: 63, serialNo: 63, categoryId: "night-spl", categoryName: "NIGHT (SPL)", name: "jQube yellow crackling(2pcs)", unit: "1 Box", originalPrice: 1025, image: "assets/products/cat_night_fountains.jpg" },
    { id: 64, serialNo: 64, categoryId: "night-spl", categoryName: "NIGHT (SPL)", name: "Revolt pop corn (2pcs)", unit: "1 Box", originalPrice: 1025, image: "assets/products/cat_night_fountains.jpg" },
    { id: 65, serialNo: 65, categoryId: "night-spl", categoryName: "NIGHT (SPL)", name: "Revita star crackling(2pcs)", unit: "1 Box", originalPrice: 1025, image: "assets/products/cat_night_fountains.jpg" },
    { id: 66, serialNo: 66, categoryId: "night-spl", categoryName: "NIGHT (SPL)", name: "Bod boy(3pcs)", unit: "1 Box", originalPrice: 1900, image: "assets/products/cat_night_fountains.jpg" },
    { id: 67, serialNo: 67, categoryId: "night-spl", categoryName: "NIGHT (SPL)", name: "Water crame", unit: "1 Box", originalPrice: 875, image: "assets/products/cat_night_fountains.jpg" },
    { id: 68, serialNo: 68, categoryId: "night-spl", categoryName: "NIGHT (SPL)", name: "Tin (mix)", unit: "1 Box", originalPrice: 700, image: "assets/products/cat_night_fountains.jpg" },

    // 12. KIDS SPECIAL (Part 1)
    { id: 69, serialNo: 69, categoryId: "kids-special", categoryName: "KIDS SPECIAL", name: "scooby -1200", unit: "1 Box", originalPrice: 1100, image: "assets/products/cat_kids_special.jpg" },
    { id: 70, serialNo: 70, categoryId: "kids-special", categoryName: "KIDS SPECIAL", name: "Holiday Tours (bus)", unit: "1 Box", originalPrice: 1050, image: "assets/products/cat_kids_special.jpg" },
    { id: 71, serialNo: 71, categoryId: "kids-special", categoryName: "KIDS SPECIAL", name: "Inky pinky", unit: "1 Box", originalPrice: 1000, image: "assets/products/cat_kids_special.jpg" },
    { id: 72, serialNo: 72, categoryId: "kids-special", categoryName: "KIDS SPECIAL", name: "Elephant Shower(5pcs)", unit: "1 Box", originalPrice: 600, image: "assets/products/cat_kids_special.jpg" },
    { id: 73, serialNo: 73, categoryId: "kids-special", categoryName: "KIDS SPECIAL", name: "Warriar Sword", unit: "1 Box", originalPrice: 625, image: "assets/products/cat_kids_special.jpg" },
    { id: 74, serialNo: 74, categoryId: "kids-special", categoryName: "KIDS SPECIAL", name: "pistol gun(5pcs)", unit: "1 Box", originalPrice: 1125, image: "assets/products/cat_kids_special.jpg" },
    { id: 75, serialNo: 75, categoryId: "kids-special", categoryName: "KIDS SPECIAL", name: "Popeye (5pcs)", unit: "1 Box", originalPrice: 1000, image: "assets/products/cat_kids_special.jpg" },

    // 13. PENCIL CRACKERS
    { id: 76, serialNo: 76, categoryId: "pencil", categoryName: "PENCIL CRACKERS", name: "Selfie stick", unit: "1 Box", originalPrice: 550, image: "assets/products/cat_sparklers.jpg" },
    { id: 77, serialNo: 77, categoryId: "pencil", categoryName: "PENCIL CRACKERS", name: "Color smoke(3 color)", unit: "1 Box", originalPrice: 650, image: "assets/products/cat_sparklers.jpg" },
    { id: 78, serialNo: 78, categoryId: "pencil", categoryName: "PENCIL CRACKERS", name: "Jelly bean candle", unit: "1 Box", originalPrice: 480, image: "assets/products/cat_sparklers.jpg" },

    // 14. ROCKETS
    { id: 79, serialNo: 79, categoryId: "rockets", categoryName: "ROCKETS", name: "Lunick Rockets", unit: "1 Box", originalPrice: 550, image: "assets/products/cat_rockets.jpg" },
    { id: 80, serialNo: 80, categoryId: "rockets", categoryName: "ROCKETS", name: "Musical Rockets", unit: "1 Box", originalPrice: 1000, image: "assets/products/cat_rockets.jpg" },
    { id: 81, serialNo: 81, categoryId: "rockets", categoryName: "ROCKETS", name: "Mega rockets(mix)", unit: "1 Box", originalPrice: 1700, image: "assets/products/cat_rockets.jpg" },

    // 15. SKY SHOTS
    { id: 82, serialNo: 82, categoryId: "sky-shots", categoryName: "SKY SHOTS", name: "7 shots", unit: "1 Box", originalPrice: 480, image: "assets/products/cat_rockets.jpg" },
    { id: 83, serialNo: 83, categoryId: "sky-shots", categoryName: "SKY SHOTS", name: "Peanuts", unit: "1 Box", originalPrice: 800, image: "assets/products/cat_rockets.jpg" },

    // 16. FANCY PIPE
    { id: 84, serialNo: 84, categoryId: "fancy-pipe", categoryName: "FANCY PIPE", name: "Chotta Fancy", unit: "1 Box", originalPrice: 225, image: "assets/products/cat_fancy_pipe.jpg" },
    { id: 85, serialNo: 85, categoryId: "fancy-pipe", categoryName: "FANCY PIPE", name: "2\" Fancy (single)", unit: "1 Box", originalPrice: 450, image: "assets/products/cat_fancy_pipe.jpg" },
    { id: 86, serialNo: 86, categoryId: "fancy-pipe", categoryName: "FANCY PIPE", name: "2\" Fancy (3 pcs)", unit: "1 Box", originalPrice: 1400, image: "assets/products/cat_fancy_pipe.jpg" },
    { id: 87, serialNo: 87, categoryId: "fancy-pipe", categoryName: "FANCY PIPE", name: "3 1/2 Fancy", unit: "1 Box", originalPrice: 1450, image: "assets/products/cat_fancy_pipe.jpg" },
    { id: 88, serialNo: 88, categoryId: "fancy-pipe", categoryName: "FANCY PIPE", name: "4\" Fancy(Single)", unit: "1 Box", originalPrice: 1650, image: "assets/products/cat_fancy_pipe.jpg" },
    { id: 89, serialNo: 89, categoryId: "fancy-pipe", categoryName: "FANCY PIPE", name: "4\" Fancy (oabble Boll)", unit: "1 Box", originalPrice: 2400, image: "assets/products/cat_fancy_pipe.jpg" },
    { id: 90, serialNo: 90, categoryId: "fancy-pipe", categoryName: "FANCY PIPE", name: "4\" Fancy (2pcs)", unit: "1 Box", originalPrice: 3050, image: "assets/products/cat_fancy_pipe.jpg" },

    // 17. 4" FANCY SPL (WOW STAR)
    { id: 91, serialNo: 91, categoryId: "wow-star", categoryName: "4\" FANCY SPL (WOW STAR)", name: "Golden eye", unit: "1 Box", originalPrice: 1950, image: "assets/products/cat_fancy_pipe.jpg" },
    { id: 92, serialNo: 92, categoryId: "wow-star", categoryName: "4\" FANCY SPL (WOW STAR)", name: "Wow lemon", unit: "1 Box", originalPrice: 2250, image: "assets/products/cat_fancy_pipe.jpg" },
    { id: 93, serialNo: 93, categoryId: "wow-star", categoryName: "4\" FANCY SPL (WOW STAR)", name: "Wow pink", unit: "1 Box", originalPrice: 2250, image: "assets/products/cat_fancy_pipe.jpg" },
    { id: 94, serialNo: 94, categoryId: "wow-star", categoryName: "4\" FANCY SPL (WOW STAR)", name: "Wow color", unit: "1 Box", originalPrice: 2250, image: "assets/products/cat_fancy_pipe.jpg" },
    { id: 95, serialNo: 95, categoryId: "wow-star", categoryName: "4\" FANCY SPL (WOW STAR)", name: "7 Wonders", unit: "1 Box", originalPrice: 1950, image: "assets/products/cat_fancy_pipe.jpg" },
    { id: 96, serialNo: 96, categoryId: "wow-star", categoryName: "4\" FANCY SPL (WOW STAR)", name: "Star War", unit: "1 Box", originalPrice: 2250, image: "assets/products/cat_fancy_pipe.jpg" },
    { id: 97, serialNo: 97, categoryId: "wow-star", categoryName: "4\" FANCY SPL (WOW STAR)", name: "4\"Fancy (2pcs) vadivel f/w", unit: "1 Box", originalPrice: 4300, image: "assets/products/cat_fancy_pipe.jpg" },

    // 18. MULTI COLOR
    { id: 98, serialNo: 98, categoryId: "multi-color", categoryName: "MULTI COLOR", name: "12 shot whistling", unit: "1 Box", originalPrice: 1500, image: "assets/products/cat_night_fountains.jpg" },
    { id: 99, serialNo: 99, categoryId: "multi-color", categoryName: "MULTI COLOR", name: "15 shot multicolor", unit: "1 Box", originalPrice: 1450, image: "assets/products/cat_night_fountains.jpg" },
    { id: 100, serialNo: 100, categoryId: "multi-color", categoryName: "MULTI COLOR", name: "25 rider", unit: "1 Box", originalPrice: 1400, image: "assets/products/cat_night_fountains.jpg" },
    { id: 101, serialNo: 101, categoryId: "multi-color", categoryName: "MULTI COLOR", name: "30 shot Multicolor", unit: "1 Box", originalPrice: 2000, image: "assets/products/cat_night_fountains.jpg" },
    { id: 102, serialNo: 102, categoryId: "multi-color", categoryName: "MULTI COLOR", name: "30 shot crackling", unit: "1 Box", originalPrice: 2225, image: "assets/products/cat_night_fountains.jpg" },
    { id: 103, serialNo: 103, categoryId: "multi-color", categoryName: "MULTI COLOR", name: "60 shot Multicolor", unit: "1 Box", originalPrice: 4000, image: "assets/products/cat_night_fountains.jpg" },
    { id: 104, serialNo: 104, categoryId: "multi-color", categoryName: "MULTI COLOR", name: "120 shot multicolor", unit: "1 Box", originalPrice: 8000, image: "assets/products/cat_night_fountains.jpg" },

    // 19. KIDS SPECIAL (Part 2) - Continues with KIDS SPECIAL categoryId
    { id: 105, serialNo: 105, categoryId: "kids-special", categoryName: "KIDS SPECIAL", name: "240 shot multicolor", unit: "1 Box", originalPrice: 16000, image: "assets/products/cat_kids_special.jpg" },
    { id: 106, serialNo: 106, categoryId: "kids-special", categoryName: "KIDS SPECIAL", name: "500 shot multicolor", unit: "1 Box", originalPrice: 30000, image: "assets/products/cat_kids_special.jpg" },
    { id: 107, serialNo: 107, categoryId: "kids-special", categoryName: "KIDS SPECIAL", name: "10*10 IPL shots", unit: "1 Box", originalPrice: 14500, image: "assets/products/cat_kids_special.jpg" },

    // 20. SPARKLERS
    { id: 108, serialNo: 108, categoryId: "sparklers", categoryName: "SPARKLERS", name: "7 cm electric", unit: "1 Box", originalPrice: 45, image: "assets/products/cat_sparklers.jpg" },
    { id: 109, serialNo: 109, categoryId: "sparklers", categoryName: "SPARKLERS", name: "10 cm electric", unit: "1 Box", originalPrice: 80, image: "assets/products/cat_sparklers.jpg" },
    { id: 110, serialNo: 110, categoryId: "sparklers", categoryName: "SPARKLERS", name: "10 cm green", unit: "1 Box", originalPrice: 90, image: "assets/products/cat_sparklers.jpg" },
    { id: 111, serialNo: 111, categoryId: "sparklers", categoryName: "SPARKLERS", name: "12 cm electric", unit: "1 Box", originalPrice: 125, image: "assets/products/cat_sparklers.jpg" },
    { id: 112, serialNo: 112, categoryId: "sparklers", categoryName: "SPARKLERS", name: "12 cm green", unit: "1 Box", originalPrice: 150, image: "assets/products/cat_sparklers.jpg" },
    { id: 113, serialNo: 113, categoryId: "sparklers", categoryName: "SPARKLERS", name: "15 cm electric", unit: "1 Box", originalPrice: 200, image: "assets/products/cat_sparklers.jpg" },
    { id: 114, serialNo: 114, categoryId: "sparklers", categoryName: "SPARKLERS", name: "15 cm color", unit: "1 Box", originalPrice: 200, image: "assets/products/cat_sparklers.jpg" },
    { id: 115, serialNo: 115, categoryId: "sparklers", categoryName: "SPARKLERS", name: "15 cm Green", unit: "1 Box", originalPrice: 230, image: "assets/products/cat_sparklers.jpg" },
    { id: 116, serialNo: 116, categoryId: "sparklers", categoryName: "SPARKLERS", name: "15 cm red", unit: "1 Box", originalPrice: 240, image: "assets/products/cat_sparklers.jpg" },
    { id: 117, serialNo: 117, categoryId: "sparklers", categoryName: "SPARKLERS", name: "30 cm electric", unit: "1 Box", originalPrice: 200, image: "assets/products/cat_sparklers.jpg" },
    { id: 118, serialNo: 118, categoryId: "sparklers", categoryName: "SPARKLERS", name: "30 cm color", unit: "1 Box", originalPrice: 200, image: "assets/products/cat_sparklers.jpg" },
    { id: 119, serialNo: 119, categoryId: "sparklers", categoryName: "SPARKLERS", name: "30 cm Green", unit: "1 Box", originalPrice: 230, image: "assets/products/cat_sparklers.jpg" },
    { id: 120, serialNo: 120, categoryId: "sparklers", categoryName: "SPARKLERS", name: "30 cm red", unit: "1 Box", originalPrice: 240, image: "assets/products/cat_sparklers.jpg" },
    { id: 121, serialNo: 121, categoryId: "sparklers", categoryName: "SPARKLERS", name: "50 cm electric", unit: "1 Box", originalPrice: 900, image: "assets/products/cat_sparklers.jpg" },
    { id: 122, serialNo: 122, categoryId: "sparklers", categoryName: "SPARKLERS", name: "Dancing umbrella", unit: "1 Box", originalPrice: 1050, image: "assets/products/cat_sparklers.jpg" },

    // 21. MATCH BOX
    { id: 123, serialNo: 123, categoryId: "match-box", categoryName: "MATCH BOX", name: "Fashion Funees(Premium)", unit: "1 Box", originalPrice: 200, image: "assets/products/placeholder.svg" },
    { id: 124, serialNo: 124, categoryId: "match-box", categoryName: "MATCH BOX", name: "Twister (Premium)", unit: "1 Box", originalPrice: 1100, image: "assets/products/placeholder.svg" },
    { id: 125, serialNo: 125, categoryId: "match-box", categoryName: "MATCH BOX", name: "Super Deluxe", unit: "1 Box", originalPrice: 450, image: "assets/products/placeholder.svg" },
    { id: 126, serialNo: 126, categoryId: "match-box", categoryName: "MATCH BOX", name: "Mega Deluxe", unit: "1 Box", originalPrice: 1250, image: "assets/products/placeholder.svg" }
];

// Shared with Netlify Functions so client and server price from one catalog.
// The browser has no `module`, so this is a no-op there.
if (typeof module !== 'undefined' && module.exports) {
    module.exports = { products };
}
