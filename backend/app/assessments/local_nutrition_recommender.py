from __future__ import annotations

from dataclasses import dataclass
from typing import Any


@dataclass(frozen=True)
class LocalFoodItem:
    key: str
    category: str
    names: dict[str, str]
    benefits: dict[str, list[str]]
    affordability: dict[str, str]
    est_cost_inr: str
    focus_tags: tuple[str, ...]
    allergen_tags: tuple[str, ...] = ()
    non_veg_only: bool = False
    egg_based: bool = False
    choking_caution_under_4y: bool = False
    alternatives: dict[str, list[str]] | None = None


ODISHA_FOOD_CATALOG: tuple[LocalFoodItem, ...] = (
    LocalFoodItem(
        key="ragi",
        category="millet",
        names={
            "en": "Ragi (Mandia)",
            "hi": "रागी (मंडिया)",
            "or": "ମାଣ୍ଡିଆ (ରାଗି)",
        },
        benefits={
            "en": [
                "Rich in calcium and dietary fibre for bone and gut health.",
                "Provides steady energy and plant-based iron.",
                "Locally grown, drought-resilient, and very affordable across Odisha.",
            ],
            "hi": [
                "हड्डियों और पाचन के लिए कैल्शियम और डाइटरी फाइबर से भरपूर।",
                "लगातार ऊर्जा और पौध-आधारित आयरन प्रदान करता है।",
                "ओडिशा में आसानी से उपलब्ध और बहुत किफायती स्थानीय अनाज।",
            ],
            "or": [
                "ହାଡ଼ ଓ ପାଚନ ପାଇଁ କ୍ୟାଲସିୟମ ଏବଂ ଫାଇବରରେ ଭରପୂର।",
                "ସ୍ଥିର ଶକ୍ତି ଏବଂ ଉଦ୍ଭିଦ-ଆଧାରିତ ଆଇରନ ଯୋଗାଏ।",
                "ଓଡ଼ିଶାରେ ସହଜରେ ଉପଲବ୍ଧ ଏବଂ ଅତ୍ୟନ୍ତ ସୁଲଭ ସ୍ଥାନୀୟ ଖାଦ୍ୟ।",
            ],
        },
        affordability={"en": "Very Affordable (₹35–50/kg)", "hi": "अत्यंत किफायती (₹35–50/किग्रा)", "or": "ଅତ୍ୟନ୍ତ ସୁଲଭ (₹35–50/କିଗ୍ରା)"},
        est_cost_inr="₹4–7 / serving",
        focus_tags=("growth", "iron", "general"),
        alternatives={"en": ["Suji / Jowar porridge", "Parboiled rice flakes (Chuda)"], "hi": ["सूजी / ज्वार दलिया", "चिवड़ा (पोहा)"], "or": ["ସୁଜି / ଚୁଡ଼ା ଜାଉ", "ଜୁଆର ଖିଚୁଡ଼ି"]},
    ),
    LocalFoodItem(
        key="rice",
        category="cereal",
        names={
            "en": "Parboiled Rice (Usuna Chaula)",
            "hi": "उसना चावल (पारबॉयल्ड राइस)",
            "or": "ଉଷୁନା ଚାଉଳ",
        },
        benefits={
            "en": [
                "Primary affordable energy carbohydrate source for growing children.",
                "Parboiled rice retains more B-vitamins than polished white rice.",
                "Pairs easily with dal and green leafy vegetables for complete meals.",
            ],
            "hi": [
                "बढ़ते बच्चों के लिए ऊर्जा (कार्बोहाइड्रेट) का मुख्य और किफायती स्रोत।",
                "सामान्य सफेद चावल की तुलना में इसमें अधिक विटामिन-B रहता है।",
                "दाल और हरी पत्तेदार सब्ज़ियों के साथ संतुलित भोजन बनाता है।",
            ],
            "or": [
                "ବଢୁଥିବା ପିଲାଙ୍କ ପାଇଁ ଶକ୍ତିର ମୁଖ୍ୟ ଓ ସୁଲଭ ଉତ୍ସ।",
                "ସାଧାରଣ ଧଳା ଚାଉଳ ଅପେକ୍ଷା ଏଥିରେ ଅଧିକ ଭିଟାମିନ-B ଥାଏ।",
                "ଡାଲି ଓ ଶାଗ ସହିତ ସମ୍ପୂର୍ଣ୍ଣ ସନ୍ତୁଳିତ ଆହାର ତିଆରି କରେ।",
            ],
        },
        affordability={"en": "Very Affordable (PDS / ₹30–40/kg)", "hi": "अत्यंत किफायती (PDS / ₹30–40/किग्रा)", "or": "ଅତ୍ୟନ୍ତ ସୁଲଭ (PDS / ₹30–40/କିଗ୍ରା)"},
        est_cost_inr="₹4–6 / serving",
        focus_tags=("growth", "general"),
        alternatives={"en": ["Wheat roti", "Ragi-rice mix khichdi"], "hi": ["गेहूँ की रोटी", "रागी-चावल खिचड़ी"], "or": ["ଗହମ ରୁଟି", "ମାଣ୍ଡିଆ-ଚାଉଳ ଖେଚୁଡ଼ି"]},
    ),
    LocalFoodItem(
        key="dal",
        category="pulse",
        names={
            "en": "Moong / Arhar Dal (Dali)",
            "hi": "मूंग / अरहर दाल",
            "or": "ମୁଗ / ହରଡ଼ ଡାଲି",
        },
        benefits={
            "en": [
                "Essential plant protein for muscle and height-weight catch-up.",
                "Contains folate and iron supporting healthy blood formation.",
                "Easy to mash for toddlers when cooked soft with a drop of oil/ghee.",
            ],
            "hi": [
                "मांसपेशियों और वजन-लंबाई बढ़ाने के लिए आवश्यक प्लांट प्रोटीन।",
                "स्वस्थ रक्त निर्माण के लिए फोलेट और आयरन से युक्त।",
                "हल्के घी/तेल के साथ पकाने पर छोटे बच्चों के लिए पचाने में आसान।",
            ],
            "or": [
                "ମାଂସପେଶୀ ଓ ଓଜନ-ଉଚ୍ଚତା ବୃଦ୍ଧି ପାଇଁ ଆବଶ୍ୟକୀୟ ପ୍ରୋଟିନ।",
                "ରକ୍ତ ଗଠନ ପାଇଁ ଫୋଲେଟ ଓ ଆଇରନରେ ସମୃଦ୍ଧ।",
                "ଟିକେ ଘିଅ/ତେଲ ସହ ନରମ କରି ରାନ୍ଧିଲେ ଶିଶୁ ସହଜରେ ଖାଇପାରେ।",
            ],
        },
        affordability={"en": "Affordable (₹90–120/kg)", "hi": "किफायती (₹90–120/किग्रा)", "or": "ସୁଲଭ (₹90–120/କିଗ୍ରା)"},
        est_cost_inr="₹6–9 / serving",
        focus_tags=("growth", "iron", "general"),
        alternatives={"en": ["Masoor dal", "Roasted Bengal gram (Chana sattu)"], "hi": ["मसूर दाल", "भुना चना सत्तू"], "or": ["ମସୁର ଡାଲି", "ଭଜା ବୁଟ ଛତୁଆ"]},
    ),
    LocalFoodItem(
        key="greens",
        category="leafy_veg",
        names={
            "en": "Green Leafy Vegetables (Sajana / Palak / Poi Saaga)",
            "hi": "हरी पत्तेदार सब्ज़ियाँ (सहजन / पालक / पोई साग)",
            "or": "ସଜନା / ପାଳଙ୍ଗ / ପୋଇ ଶାଗ",
        },
        benefits={
            "en": [
                "Rich in natural iron, folate, and Vitamin A for immunity and hemoglobin support.",
                "Sajana (moringa) leaves are widely grown in Odisha backyards at near-zero cost.",
                "Best paired with Vitamin C (lemon/amla/guava) to improve iron absorption.",
            ],
            "hi": [
                "रोग प्रतिरोधक क्षमता और हीमोग्लोबिन के लिए आयरन, फोलेट और विटामिन-A से भरपूर।",
                "सहजन (मोरिंगा) की पत्तियाँ ग्रामीण घरों में बिना किसी खर्च के मिल जाती हैं।",
                "नींबू/आंवला/अमरूद (विटामिन-C) के साथ खाने से आयरन का अवशोषण बढ़ता है।",
            ],
            "or": [
                "ରୋଗ ପ୍ରତିରୋଧକ ଶକ୍ତି ଓ ହିମୋଗ୍ଲୋବିନ ପାଇଁ ଆଇରନ, ଫୋଲେଟ ଓ ଭିଟାମିନ-A ରେ ଭରପୂର।",
                "ସଜନା ଶାଗ ଓଡ଼ିଶାର ବାଡ଼ିବଗିଚାରେ ବିନା ଖର୍ଚ୍ଚରେ ସହଜରେ ମିଳେ।",
                "ଲେମ୍ବୁ/ଅଁଳା/ପିଜୁଳି (ଭିଟାମିନ-C) ସହ ଖାଇଲେ ଆଇରନ ଶୋଷଣ ବଢ଼େ।",
            ],
        },
        affordability={"en": "Very Low Cost / Kitchen Garden", "hi": "बेहद सस्ता / घरेलू बगीचा", "or": "ଅତି କମ୍ ଖର୍ଚ୍ଚ / ବାଡ଼ିବଗିଚା"},
        est_cost_inr="₹2–5 / serving",
        focus_tags=("iron", "general"),
        alternatives={"en": ["Amaranth leaves (Khada saaga)", "Pumpkin leaves"], "hi": ["चौलाई साग", "कद्दू के पत्ते"], "or": ["ଖଡ଼ା ଶାଗ", "କଖାରୁ ଶାଗ"]},
    ),
    LocalFoodItem(
        key="seasonal_fruits",
        category="fruit",
        names={
            "en": "Seasonal Fruits (Guava / Banana / Papaya / Amla)",
            "hi": "मौसमी फल (अमरूद / केला / पपीता / आंवला)",
            "or": "ଋତୁକାଳୀନ ଫଳ (ପିଜୁଳି / କଦଳୀ / ଅମୃତଭଣ୍ଡା / ଅଁଳା)",
        },
        benefits={
            "en": [
                "Guava & amla supply Vitamin C, boosting absorption of iron from dal and greens.",
                "Banana provides quick energy and potassium for active growth.",
                "Papaya supports Vitamin A and healthy digestion.",
            ],
            "hi": [
                "अमरूद और आंवला में विटामिन-C होता है, जो दाल और साग से आयरन सोखने में मदद करता है।",
                "केला तुरंत ऊर्जा और पोटैशियम देता है।",
                "पपीता विटामिन-A और अच्छे पाचन में सहायक है।",
            ],
            "or": [
                "ପିଜୁଳି ଓ ଅଁଳାରେ ଥିବା ଭିଟାମିନ-C ଡାଲି ଓ ଶାଗରୁ ଆଇରନ ଶୋଷଣରେ ସାହାଯ୍ୟ କରେ।",
                "କଦଳୀ ତୁରନ୍ତ ଶକ୍ତି ଓ ପୋଟାସିୟମ ଯୋଗାଏ।",
                "ଅମୃତଭଣ୍ଡା ଭିଟାମିନ-A ଓ ସୁସ୍ଥ ପାଚନ ପାଇଁ ଉତ୍ତମ।",
            ],
        },
        affordability={"en": "Low Cost (₹20–40/kg)", "hi": "कम लागत (₹20–40/किग्रा)", "or": "କମ୍ ଖର୍ଚ୍ଚ (₹20–40/କିଗ୍ରା)"},
        est_cost_inr="₹4–8 / serving",
        focus_tags=("iron", "general", "growth"),
        alternatives={"en": ["Lemon squeeze on dal-rice", "Ripe mango / orange in season"], "hi": ["दाल-चावल पर नींबू", "मौसमी संतरा / आम"], "or": ["ଡାଲି-ଭାତରେ ଲେମ୍ବୁ ରସ", "ଋତୁକାଳୀନ କମଳା / ଆମ୍ବ"]},
    ),
    LocalFoodItem(
        key="eggs",
        category="egg",
        names={
            "en": "Boiled / Scrambled Egg",
            "hi": "उबला / भुर्जी अंडा",
            "or": "ସିଝା / ଭୁର୍ଜି ଅଣ୍ଡା",
        },
        benefits={
            "en": [
                "High-quality complete protein and healthy fats supporting catch-up growth.",
                "Provides Vitamin B12, choline, and iron.",
                "Often available via Anganwadi / Mid-Day Meal (MDM) programmes in Odisha.",
            ],
            "hi": [
                "वजन और लंबाई सुधारने के लिए उच्च-गुणवत्ता वाला पूर्ण प्रोटीन और स्वस्थ वसा।",
                "विटामिन-B12, कोलीन और आयरन का अच्छा स्रोत।",
                "आंगनवाड़ी और स्कूल मध्याह्न भोजन योजना में भी उपलब्ध।",
            ],
            "or": [
                "ଓଜନ ଓ ଉଚ୍ଚତା ବୃଦ୍ଧି ପାଇଁ ଉଚ୍ଚମାନର ସମ୍ପୂର୍ଣ୍ଣ ପ୍ରୋଟିନ ଏବଂ ସୁସ୍ଥ ଚର୍ବି।",
                "ଭିଟାମିନ-B12, କୋଲିନ ଏବଂ ଆଇରନର ଉତ୍ତମ ଉତ୍ସ।",
                "ଓଡ଼ିଶାର ଅଙ୍ଗନୱାଡ଼ି ଓ ମଧ୍ୟାହ୍ନ ଭୋଜନରେ ମଧ୍ୟ ଉପଲବ୍ଧ।",
            ],
        },
        affordability={"en": "Low Cost (₹6–7/egg)", "hi": "किफायती (₹6–7/अंडा)", "or": "ସୁଲଭ (₹6–7/ଅଣ୍ଡା)"},
        est_cost_inr="₹6–7 / egg",
        focus_tags=("growth", "iron", "general"),
        allergen_tags=("egg",),
        egg_based=True,
        alternatives={"en": ["Thick moong dal + paneer/soybean", "Roasted chana sattu"], "hi": ["गाढ़ी मूंग दाल + पनीर/सोयाबीन", "भुना चना सत्तू"], "or": ["ବହଳିଆ ମୁଗ ଡାଲି + ଛେନା/ସୋୟାବିନ", "ଭଜା ବୁଟ ଛତୁଆ"]},
    ),
    LocalFoodItem(
        key="milk_curd",
        category="dairy",
        names={
            "en": "Milk & Curd (Dahi / Chhena)",
            "hi": "दूध और दही / छेना",
            "or": "କ୍ଷୀର ଏବଂ ଦହି / ଛେନା",
        },
        benefits={
            "en": [
                "Supports calcium, phosphorus, and protein intake for bone growth.",
                "Curd adds gut-friendly probiotics; avoid giving dairy right alongside iron-rich meals.",
            ],
            "hi": [
                "हड्डियों के विकास के लिए कैल्शियम, फॉस्फोरस और प्रोटीन प्रदान करता है।",
                "दही पाचन में मदद करता है; आयरन-युक्त भोजन के साथ नहीं बल्कि अलग समय पर दें।",
            ],
            "or": [
                "ହାଡ଼ ବିକାଶ ପାଇଁ କ୍ୟାଲସିୟମ, ଫସଫରସ ଓ ପ୍ରୋଟିନ ଯୋଗାଏ।",
                "ଦହି ପାଚନ ପାଇଁ ଭଲ; ଆଇରନ ଯୁକ୍ତ ଖାଦ୍ୟ ସହ ନୁହେଁ ବରଂ ଅଲଗା ସମୟରେ ଦିଅନ୍ତୁ।",
            ],
        },
        affordability={"en": "Moderate (₹25–35 / 500ml)", "hi": "मध्यम (₹25–35 / 500ml)", "or": "ମଧ୍ୟମ (₹25–35 / 500ml)"},
        est_cost_inr="₹8–12 / serving",
        focus_tags=("growth", "general"),
        allergen_tags=("milk", "dairy", "lactose"),
        alternatives={"en": ["Ragi porridge (high calcium)", "Soybean / sesame-jaggery chikki"], "hi": ["रागी दलिया (कैल्शियम युक्त)", "सोयाबीन / तिल-गुड़"], "or": ["ମାଣ୍ଡିଆ ଜାଉ (କ୍ୟାଲସିୟମ ଯୁକ୍ତ)", "ସୋୟାବିନ / ରାଶି-ଗୁଡ଼"]},
    ),
    LocalFoodItem(
        key="groundnuts",
        category="nuts_legumes",
        names={
            "en": "Roasted Groundnuts (Badam) / Groundnut Paste",
            "hi": "भुनी मूंगफली / मूंगफली पेस्ट",
            "or": "ଭଜା ଚିନାବାଦାମ / ବାଦାମ ବଟା",
        },
        benefits={
            "en": [
                "Energy-dense healthy fats and protein ideal for underweight children.",
                "Groundnut-jaggery chikki is an affordable, popular Odisha snack.",
                "Must be finely crushed/powdered for children under 4 years to avoid choking.",
            ],
            "hi": [
                "कम वजन वाले बच्चों के लिए ऊर्जा से भरपूर स्वस्थ वसा और प्रोटीन।",
                "मूंगफली-गुड़ की चिक्की किफायती और पौष्टिक नाश्ता है।",
                "4 वर्ष से छोटे बच्चों को घुटन से बचाने के लिए बारीक पीसकर दें।",
            ],
            "or": [
                "କମ୍ ଓଜନ ଥିବା ପିଲାଙ୍କ ପାଇଁ ଶକ୍ତିଦାୟକ ସୁସ୍ଥ ଚର୍ବି ଓ ପ୍ରୋଟିନ।",
                "ବାଦାମ-ଗୁଡ଼ ଚିକ୍କି ଓଡ଼ିଶାର ଏକ ସୁଲଭ ଓ ପୁଷ୍ଟିକର ଜଳଖିଆ।",
                "4 ବର୍ଷରୁ କମ୍ ପିଲାଙ୍କୁ ଗୁଣ୍ଡ କରି କିମ୍ବା ବାଟି କରି ଦିଅନ୍ତୁ।",
            ],
        },
        affordability={"en": "Affordable (₹90–110/kg)", "hi": "किफायती (₹90–110/किग्रा)", "or": "ସୁଲଭ (₹90–110/କିଗ୍ରା)"},
        est_cost_inr="₹5–8 / serving",
        focus_tags=("growth", "general"),
        allergen_tags=("nut", "peanut", "groundnut"),
        choking_caution_under_4y=True,
        alternatives={"en": ["Roasted Bengal gram (Chana) powder", "Sesame (Rashi) + jaggery"], "hi": ["भुना चना सत्तू", "तिल-गुड़ लड्डू"], "or": ["ଭଜା ବୁଟ ଛତୁଆ", "ରାଶି-ଗୁଡ଼ ଲଡ଼ୁ"]},
    ),
    LocalFoodItem(
        key="chana",
        category="pulse",
        names={
            "en": "Boiled Chana / Chana Sattu",
            "hi": "उबला चना / चना सत्तू",
            "or": "ସିଝା ବୁଟ / ବୁଟ ଛତୁଆ",
        },
        benefits={
            "en": [
                "Rich in plant protein, fibre, and non-heme iron.",
                "Sattu mixed with warm water/milk or jaggery makes an instant nutrient-dense meal.",
            ],
            "hi": [
                "पौध-प्रोटीन, फाइबर और आयरन का उत्कृष्ट स्रोत।",
                "सत्तू को गुनगुने पानी या गुड़ के साथ मिलाकर तुरंत पौष्टिक भोजन बनाया जा सकता है।",
            ],
            "or": [
                "ଉଦ୍ଭିଦ ପ୍ରୋଟିନ, ଫାଇବର ଓ ଆଇରନର ଉତ୍ତମ ଉତ୍ସ।",
                "ବୁଟ ଛତୁଆକୁ ଗୁଡ଼ କିମ୍ବା ଉଷୁମ ପାଣି ସହ ମିଶାଇ ତୁରନ୍ତ ପୁଷ୍ଟିକର ଖାଦ୍ୟ ଦିଆଯାଇପାରେ।",
            ],
        },
        affordability={"en": "Affordable (₹75–95/kg)", "hi": "किफायती (₹75–95/किग्रा)", "or": "ସୁଲଭ (₹75–95/କିଗ୍ରା)"},
        est_cost_inr="₹5–7 / serving",
        focus_tags=("growth", "iron", "general"),
        choking_caution_under_4y=True,
        alternatives={"en": ["Mashed moong dal", "Sprouted moong cheela"], "hi": ["मसली हुई मूंग दाल", "अंकुरित मूंग चीला"], "or": ["ଚକଟା ମୁଗ ଡାଲି", "ଗଜା ମୁଗ ଚକୁଳି"]},
    ),
    LocalFoodItem(
        key="sweet_potato",
        category="tuber",
        names={
            "en": "Boiled Sweet Potato (Kanda Mula)",
            "hi": "उबला शकरकंद",
            "or": "ସିଝା କନ୍ଦମୂଳ",
        },
        benefits={
            "en": [
                "Rich in complex carbohydrates, fibre, and beta-carotene (Vitamin A).",
                "Naturally sweet, soft texture ideal for young children.",
            ],
            "hi": [
                "कॉम्प्लेक्स कार्बोहाइड्रेट, फाइबर और बीटा-कैरोटीन (विटामिन-A) से भरपूर।",
                "प्राकृतिक रूप से मीठा और नरम, छोटे बच्चों के लिए उपयुक्त।",
            ],
            "or": [
                "ଜଟିଳ ଶ୍ୱେତସାର, ଫାଇବର ଓ ଭିଟାମିନ-A (ବିଟା-କ୍ୟାରୋଟିନ)ରେ ସମୃଦ୍ଧ।",
                "ପ୍ରାକୃତିକ ମିଠା ଓ ନରମ ହୋଇଥିବାରୁ ଛୋଟ ପିଲାଙ୍କୁ ପସନ୍ଦ ଆସେ।",
            ],
        },
        affordability={"en": "Very Affordable (₹25–35/kg)", "hi": "अत्यंत किफायती (₹25–35/किग्रा)", "or": "ଅତ୍ୟନ୍ତ ସୁଲଭ (₹25–35/କିଗ୍ରା)"},
        est_cost_inr="₹4–6 / serving",
        focus_tags=("growth", "general"),
        alternatives={"en": ["Boiled potato with dal", "Ripe banana"], "hi": ["उबला आलू-दाल", "पका केला"], "or": ["ସିଝା ଆଳୁ-ଡାଲି", "ପାଚିଲା କଦଳୀ"]},
    ),
    LocalFoodItem(
        key="seasonal_veg",
        category="vegetable",
        names={
            "en": "Seasonal Vegetables (Pumpkin / Drumstick / Ridge Gourd)",
            "hi": "मौसमी सब्ज़ियाँ (कद्दू / सहजन फली / तोरई)",
            "or": "ଋତୁକାଳୀନ ପରିବା (କଖାରୁ / ସଜନା ଛୁଇଁ / ଜହ୍ନି)",
        },
        benefits={
            "en": [
                "Adds essential vitamins, minerals, and hydration to daily rice/roti meals.",
                "Yellow pumpkin provides Vitamin A for vision and immunity.",
            ],
            "hi": [
                "दैनिक दाल-चावल या रोटी में आवश्यक विटामिन और खनिज जोड़ता है।",
                "पीला कद्दू आंखों और रोग प्रतिरोधक क्षमता के लिए विटामिन-A देता है।",
            ],
            "or": [
                "ଦୈନିକ ଭାତ-ଡାଲିରେ ଆବଶ୍ୟକୀୟ ଭିଟାମିନ ଓ ଖଣିଜ ଯୋଗ କରେ।",
                "ପାଚିଲା କଖାରୁ ଆଖି ଓ ରୋଗ ପ୍ରତିରୋଧକ ଶକ୍ତି ପାଇଁ ଭିଟାମିନ-A ଦିଏ।",
            ],
        },
        affordability={"en": "Very Affordable (₹20–30/kg)", "hi": "अत्यंत किफायती (₹20–30/किग्रा)", "or": "ଅତ୍ୟନ୍ତ ସୁଲଭ (₹20–30/କିଗ୍ରା)"},
        est_cost_inr="₹3–6 / serving",
        focus_tags=("general", "growth"),
        alternatives={"en": ["Carrot / papaya curry", "Tamarind-tomato rasam"], "hi": ["गाजर / पपीता सब्ज़ी", "टमाटर रसम"], "or": ["ଗାଜର / ଅମୃତଭଣ୍ଡା ତରକାରୀ", "ଟମାଟୋ ଖଟା"]},
    ),
)


def _normalize_lang(lang: str | None) -> str:
    if lang in ("en", "hi", "or"):
        return lang
    return "en"


def _portion_for_age(age_months: float, lang: str) -> str:
    if age_months < 6:
        return {
            "en": "Exclusive breastmilk on demand (no solid foods)",
            "hi": "केवल माँ का दूध (ठोस आहार नहीं)",
            "or": "କେବଳ ମା’ କ୍ଷୀର (କଠିନ ଖାଦ୍ୟ ନୁହେଁ)",
        }[lang]
    if age_months < 12:
        return {
            "en": "2–3 tbsp soft mashed (~1/2 small katori)",
            "hi": "2–3 चम्मच नरम मसला हुआ (लगभग 1/2 छोटी कटोरी)",
            "or": "2–3 ଚାମଚ ନରମ ଚକଟା (ପ୍ରାୟ 1/2 ଛୋଟ ଗିନା)",
        }[lang]
    if age_months < 24:
        return {
            "en": "1/2 to 3/4 katori soft family food",
            "hi": "1/2 से 3/4 कटोरी नरम घरेलू भोजन",
            "or": "1/2 ରୁ 3/4 ଗିନା ନରମ ଘରୋଇ ଖାଦ୍ୟ",
        }[lang]
    if age_months < 60:
        return {
            "en": "1 full katori / 1–2 small rotis",
            "hi": "1 पूरी कटोरी / 1–2 छोटी रोटी",
            "or": "1 ପୂର୍ଣ୍ଣ ଗିନା / 1–2 ଛୋଟ ରୁଟି",
        }[lang]
    return {
        "en": "1.5 katori / 2 rotis + side",
        "hi": "1.5 कटोरी / 2 रोटी + सब्ज़ी",
        "or": "1.5 ଗିନା / 2 ରୁଟି + ତରକାରୀ",
    }[lang]


def _is_food_allowed(food: LocalFoodItem, dietary_preference: str, allergies_lower: str) -> bool:
    pref = (dietary_preference or "vegetarian").lower()
    if pref == "vegetarian" and (food.non_veg_only or food.egg_based):
        return False
    for tag in food.allergen_tags:
        if tag in allergies_lower:
            return False
    return True


def _build_reason_text(
    *,
    food: LocalFoodItem,
    lang: str,
    low_growth: bool,
    iron_risk: bool,
    age_months: float,
) -> str:
    if food.key == "ragi":
        if iron_risk or low_growth:
            return {
                "en": "Suggested for calcium, fibre, and steady energy in Odisha's local diet to support healthy growth.",
                "hi": "स्वस्थ विकास के लिए ओडिशा के स्थानीय आहार में कैल्शियम, फाइबर और ऊर्जा हेतु सुझाया गया।",
                "or": "ସୁସ୍ଥ ବିକାଶ ପାଇଁ ଓଡ଼ିଶାର ସ୍ଥାନୀୟ ଆହାରରେ କ୍ୟାଲସିୟମ, ଫାଇବର ଓ ଶକ୍ତି ଯୋଗାଇବାକୁ ପରାମର୍ଶ ଦିଆଯାଇଛି।",
            }[lang]
    if food.key in ("greens", "seasonal_fruits") and iron_risk:
        return {
            "en": "Selected because hemoglobin/anemia screening suggests iron support; combine greens with Vitamin C fruits to boost absorption.",
            "hi": "एनीमिया/कम हीमोग्लोबिन जोखिम के कारण चयनित; आयरन अवशोषण बढ़ाने के लिए हरी सब्ज़ी के साथ विटामिन-C फल दें।",
            "or": "ରକ୍ତହୀନତା/ଆଇରନ ଆବଶ୍ୟକତା ଥିବାରୁ ଚୟନିତ; ଆଇରନ ଶୋଷଣ ବଢ଼ାଇବାକୁ ଶାଗ ସହ ଭିଟାମିନ-C ଫଳ ଦିଅନ୍ତୁ।",
        }[lang]
    if low_growth and "growth" in food.focus_tags:
        return {
            "en": "Prioritized as an affordable, energy-and-protein-dense local food to support catch-up weight/height monitoring.",
            "hi": "कम वजन/विकास संकेतक के लिए किफायती, ऊर्जा और प्रोटीन से भरपूर स्थानीय विकल्प के रूप में प्राथमिकता दी गई।",
            "or": "କମ୍ ଓଜନ/ବିକାଶ ସୂଚକାଙ୍କ ପାଇଁ ସୁଲଭ, ଶକ୍ତି ଓ ପ୍ରୋଟିନଯୁକ୍ତ ସ୍ଥାନୀୟ ଖାଦ୍ୟ ଭାବେ ପ୍ରାଧାନ୍ୟ ଦିଆଯାଇଛି।",
        }[lang]
    if age_months < 48 and food.choking_caution_under_4y:
        return {
            "en": "Suggested as part of a varied diet; serve finely powdered or pasted (never whole nuts/chana) for children under 4 years.",
            "hi": "विविध आहार के लिए सुझाया गया; 4 वर्ष से छोटे बच्चों को साबुत नहीं बल्कि बारीक पीसकर/पेस्ट बनाकर दें।",
            "or": "ବିବିଧ ଆହାର ପାଇଁ ପରାମର୍ଶ; 4 ବର୍ଷରୁ କମ୍ ପିଲାଙ୍କୁ ଗୋଟା ନ ଦେଇ ଗୁଣ୍ଡ କିମ୍ବା ବାଟି କରି ଦିଅନ୍ତୁ।",
        }[lang]
    return {
        "en": "Suggested as part of a varied, affordable Odisha-local diet matched to this child's nutritional profile.",
        "hi": "बच्चे की पोषण प्रोफ़ाइल के अनुसार विविध और किफायती स्थानीय आहार के रूप में सुझाया गया।",
        "or": "ଶିଶୁର ପୋଷଣ ଆବଶ୍ୟକତା ଅନୁସାରେ ବିବିଧ ଓ ସୁଲଭ ସ୍ଥାନୀୟ ଆହାର ଭାବେ ପରାମର୍ଶ ଦିଆଯାଇଛି।",
    }[lang]


def generate_local_nutrition_recommendations(
    *,
    child_id: int,
    child_uid: str,
    full_name: str,
    age_months: float,
    gender: str,
    height_cm: float | None,
    weight_kg: float | None,
    waz: float | None,
    haz: float | None,
    whz: float | None,
    baz: float | None,
    nutrition_risk: str,
    anemia_status: str,
    hb_g_dl: float | None,
    dietary_preference: str,
    food_allergies: str,
    lang: str = "en",
    seed_offset: int = 0,
) -> dict[str, Any]:
    """
    Deterministic, rule-based Odisha-local Smart Nutrition Recommendation Engine.
    Follows WHO IYCF & ICMR-NIN age-appropriate, allergy-safe, non-prescriptive guidelines.
    """
    lang_code = _normalize_lang(lang)
    allergies_lower = (food_allergies or "").lower()
    avoid_dairy = any(k in allergies_lower for k in ("milk", "dairy", "lactose"))
    avoid_nuts = any(k in allergies_lower for k in ("nut", "peanut", "groundnut"))
    avoid_eggs = "egg" in allergies_lower or dietary_preference.lower() == "vegetarian"

    low_growth = any(
        val is not None and val < -2.0 for val in (waz, haz, whz, baz)
    ) or nutrition_risk == "high"
    iron_risk = anemia_status in ("mild_concern", "moderate_concern", "severe_concern", "mild_anemia", "moderate_anemia", "severe_anemia") or (
        hb_g_dl is not None and hb_g_dl < 11.0
    )

    focus_areas: list[dict[str, str]] = []
    if low_growth:
        focus_areas.append({
            "key": "low_weight_growth",
            "title": {
                "en": "Low Weight / Growth Support",
                "hi": "कम वजन / वृद्धि सहायता",
                "or": "କମ୍ ଓଜନ / ବିକାଶ ସହାୟତା",
            }[lang_code],
            "guidance": {
                "en": "Prioritize energy-dense, protein-rich local meals (add 1 tsp ghee/oil to mashed dal-khichdi, ragi, groundnut/chana paste) alongside medical evaluation.",
                "hi": "चिकित्सकीय जांच के साथ-साथ ऊर्जा और प्रोटीन से भरपूर स्थानीय भोजन (खिचड़ी में 1 चम्मच घी/तेल, रागी, सत्तू/मूंगफली पेस्ट) दें।",
                "or": "ଡାକ୍ତରୀ ପରୀକ୍ଷା ସହିତ ଶକ୍ତି ଓ ପ୍ରୋଟିନଯୁକ୍ତ ସ୍ଥାନୀୟ ଖାଦ୍ୟ (ଖେଚୁଡ଼ିରେ 1 ଚାମଚ ଘିଅ/ତେଲ, ମାଣ୍ଡିଆ, ଛତୁଆ/ବାଦାମ ବଟା) ଦିଅନ୍ତୁ।",
            }[lang_code],
        })
    if iron_risk:
        focus_areas.append({
            "key": "iron_deficiency_risk",
            "title": {
                "en": "Iron-Rich Diet & Vitamin C Pairing",
                "hi": "आयरन-युक्त आहार और विटामिन-C संयोजन",
                "or": "ଆଇରନ-ଯୁକ୍ତ ଆହାର ଓ ଭିଟାମିନ-C ସଂଯୋଜନ",
            }[lang_code],
            "guidance": {
                "en": "Include leafy greens (sajana/palak saaga), dal, chana, and ragi paired with guava, amla, or lemon to aid iron absorption. Food supports care but does not replace PHC clinical assessment.",
                "hi": "आयरन अवशोषण बढ़ाने के लिए साग (सहजन/पालक), दाल, चना व रागी को अमरूद, आंवला या नींबू के साथ दें। भोजन सहायक है, डॉक्टर की जांच का विकल्प नहीं।",
                "or": "ଆଇରନ ଶୋଷଣ ବଢ଼ାଇବାକୁ ଶାଗ, ଡାଲି, ବୁଟ ଓ ମାଣ୍ଡିଆ ସହ ପିଜୁଳି, ଅଁଳା ବା ଲେମ୍ବୁ ଦିଅନ୍ତୁ। ଏହା ଡାକ୍ତରୀ ଚିକିତ୍ସାର ବିକଳ୍ପ ନୁହେଁ।",
            }[lang_code],
        })
    focus_areas.append({
        "key": "general_nutrition",
        "title": {
            "en": "Balanced Daily Diversity (ICMR-NIN / WHO)",
            "hi": "संतुलित दैनिक विविधता (ICMR-NIN / WHO)",
            "or": "ସନ୍ତୁଳିତ ଦୈନିକ ବିବିଧତା (ICMR-NIN / WHO)",
        }[lang_code],
        "guidance": {
            "en": "Combine cereals/millets, pulses, seasonal vegetables, fruits, and safe fats daily for steady growth.",
            "hi": "नियमित विकास के लिए अनाज/मिलेट्स, दालें, मौसमी सब्ज़ियाँ, फल और स्वस्थ वसा प्रतिदिन शामिल करें।",
            "or": "ନିୟମିତ ବିକାଶ ପାଇଁ ଶସ୍ୟ/ମାଣ୍ଡିଆ, ଡାଲି, ଋତୁକାଳୀନ ପରିବା, ଫଳ ଓ ସୁସ୍ଥ ଚର୍ବି ପ୍ରତିଦିନ ଖାଦ୍ୟରେ ରଖନ୍ତୁ।",
        },
    })

    safety_notices: list[str] = []
    if age_months < 6:
        safety_notices.append({
            "en": "Infant Safety (< 6 months): Exclusive breastfeeding is recommended. Do NOT give solid foods, water, honey, or cow's milk without medical advice.",
            "hi": "शिशु सुरक्षा (< 6 माह): केवल माँ का दूध दें। चिकित्सकीय सलाह के बिना ठोस भोजन, पानी या शहद न दें।",
            "or": "ଶିଶୁ ସୁରକ୍ଷା (< 6 ମାସ): କେବଳ ମା’ କ୍ଷୀର ଦିଅନ୍ତୁ। ଡାକ୍ତରୀ ପରାମର୍ଶ ବିନା କଠିନ ଖାଦ୍ୟ, ପାଣି ବା ମହୁ ଦିଅନ୍ତୁ ନାହିଁ।",
        }[lang_code])
    elif age_months < 48:
        safety_notices.append({
            "en": "Texture & Choking Safety (< 4 years): Serve nuts, groundnuts, and chana only as fine powder or smooth paste — never whole.",
            "hi": "सुरक्षा सावधानी (< 4 वर्ष): मूंगफली व चना हमेशा बारीक पीसकर या पेस्ट बनाकर दें, साबुत नहीं।",
            "or": "ସୁରକ୍ଷା ସତର୍କତା (< 4 ବର୍ଷ): ଚିନାବାଦାମ ଓ ବୁଟ ସଦାବେଳେ ଗୁଣ୍ଡ ବା ବଟା ଆକାରରେ ଦିଅନ୍ତୁ, ଗୋଟା ନୁହେଁ।",
        }[lang_code])
    if food_allergies and food_allergies.lower() not in ("none", "none reported", ""):
        safety_notices.append({
            "en": f"Allergy Filter Active: Excluded items conflicting with '{food_allergies}'.",
            "hi": f"एलर्जी फ़िल्टर सक्रिय: '{food_allergies}' से जुड़े खाद्य पदार्थ हटा दिए गए हैं।",
            "or": f"ଆଲର୍ଜି ଫିଲ୍ଟର ସକ୍ରିୟ: '{food_allergies}' ସହ ଜଡ଼ିତ ଖାଦ୍ୟ ବାଦ ଦିଆଯାଇଛି।",
        }[lang_code])

    # Filter & rank Odisha foods for this child
    allowed_foods = [f for f in ODISHA_FOOD_CATALOG if _is_food_allowed(f, dietary_preference, allergies_lower)]

    def _priority_score(f: LocalFoodItem) -> int:
        score = 0
        if low_growth and "growth" in f.focus_tags:
            score += 3
        if iron_risk and "iron" in f.focus_tags:
            score += 3
        if "general" in f.focus_tags:
            score += 1
        return score

    ranked_foods = sorted(allowed_foods, key=_priority_score, reverse=True)
    if seed_offset > 0 and len(ranked_foods) > 2:
        rot = seed_offset % len(ranked_foods)
        ranked_foods = ranked_foods[rot:] + ranked_foods[:rot]

    food_recommendations = []
    for f in ranked_foods:
        food_recommendations.append({
            "key": f.key,
            "name": f.names[lang_code],
            "category": f.category,
            "benefits": f.benefits[lang_code],
            "reason": _build_reason_text(
                food=f,
                lang=lang_code,
                low_growth=low_growth,
                iron_risk=iron_risk,
                age_months=age_months,
            ),
            "affordability": f.affordability[lang_code],
            "est_cost_inr": f.est_cost_inr,
            "alternatives": (f.alternatives or {}).get(lang_code, []),
        })

    # Build age-safe, allergy-safe Daily Meal Plan (5 slots) & 7-Day Weekly Meal Plan
    portion = _portion_for_age(age_months, lang_code)
    protein_snack_item = (
        {"en": "Boiled egg / chana sattu", "hi": "उबला अंडा / चना सत्तू", "or": "ସିଝା ଅଣ୍ଡା / ବୁଟ ଛତୁଆ"}[lang_code]
        if not avoid_eggs
        else {"en": "Roasted chana sattu with jaggery", "hi": "गुड़ के साथ भुना चना सत्तू", "or": "ଗୁଡ଼ ସହ ଭଜା ବୁଟ ଛତୁଆ"}[lang_code]
    )
    dairy_item = (
        {"en": "Warm milk or fresh curd (dahi)", "hi": "गुनगुना दूध या ताज़ा दही", "or": "ଉଷୁମ କ୍ଷୀର ବା ତାଜା ଦହି"}[lang_code]
        if not avoid_dairy
        else {"en": "Warm ragi malt (dairy-free)", "hi": "गुनगुना रागी माल्ट (बिना दूध)", "or": "ଉଷୁମ ମାଣ୍ଡିଆ ଜାଉ (କ୍ଷୀର ବିନା)"}[lang_code]
    )
    nut_snack = (
        {"en": "Groundnut-jaggery paste / crushed chikki", "hi": "मूंगफली-गुड़ पेस्ट / कुटी चिक्की", "or": "ବାଦାମ-ଗୁଡ଼ ବଟା / ଗୁଣ୍ଡ ଚିକ୍କି"}[lang_code]
        if not avoid_nuts
        else {"en": "Boiled sweet potato (kanda mula) mash", "hi": "उबला शकरकंद (मसलकर)", "or": "ସିଝା କନ୍ଦମୂଳ ଚକଟା"}[lang_code]
    )
    energy_boost = " (+ 1 tsp ghee/oil)" if low_growth else ""

    if age_months < 6:
        daily_slots = [
            {
                "slot": slot_name,
                "items": {
                    "en": "Exclusive breastmilk on demand (8–12 feeds / 24h)",
                    "hi": "मांग के अनुसार केवल माँ का दूध (24 घंटे में 8–12 बार)",
                    "or": "ଚାହିଦା ଅନୁସାରେ କେବଳ ମା’ କ୍ଷୀର (24 ଘଣ୍ଟାରେ 8–12 ଥର)",
                }[lang_code],
                "portion": portion,
                "benefits": {
                    "en": "Complete nutrition, hydration, and immunity for infants under 6 months (WHO IYCF).",
                    "hi": "6 माह से कम शिशु के लिए पूर्ण पोषण और रोग प्रतिरोधक क्षमता।",
                    "or": "6 ମାସରୁ କମ୍ ଶିଶୁ ପାଇଁ ସମ୍ପୂର୍ଣ୍ଣ ପୋଷଣ ଓ ରୋଗ ପ୍ରତିରୋଧକ ଶକ୍ତି।",
                }[lang_code],
                "affordability": {"en": "Zero extra cost", "hi": "शून्य अतिरिक्त खर्च", "or": "ଶୂନ୍ୟ ଅତିରିକ୍ତ ଖର୍ଚ୍ଚ"}[lang_code],
                "alternatives": [{"en": "Mother nutrition support (dal, greens, ragi, milk)", "hi": "माँ के लिए पौष्टिक आहार", "or": "ମା’ଙ୍କ ପାଇଁ ପୁଷ୍ଟିକର ଆହାର"}],
            }
            for slot_name in ("Breakfast", "Mid-Morning Snack", "Lunch", "Evening Snack", "Dinner")
        ]
    else:
        breakfast_variants = [
            {
                "items": f"{ODISHA_FOOD_CATALOG[0].names[lang_code]} porridge{energy_boost}",
                "benefits": ODISHA_FOOD_CATALOG[0].benefits[lang_code][0],
                "affordability": "₹5–8",
                "alternatives": ["Suji upma with vegetables", "Chuda (poha) with peas"],
            },
            {
                "items": f"Chuda / Poha with mashed moong & seasonal veg{energy_boost}",
                "benefits": "Gentle carbohydrate energy + plant protein.",
                "affordability": "₹6–10",
                "alternatives": ["Ragi idli / chitou pitha", "Wheat dalia"],
            },
        ]
        lunch_variants = [
            {
                "items": f"Soft Usuna Rice + Thick Moong Dal + Sajana/Palak Saaga + Lemon/Guava{energy_boost}",
                "benefits": "Balanced carbs, protein, natural iron + Vitamin C for iron absorption.",
                "affordability": "₹10–14",
                "alternatives": ["Khichdi with pumpkin & greens", "Rice + chana dal + tomato"],
            },
            {
                "items": f"Dalma (Dal with pumpkin/papaya/drumstick) + Soft Rice + Saaga{energy_boost}",
                "benefits": "Traditional Odisha one-pot meal rich in protein, Vitamin A, and fibre.",
                "affordability": "₹10–15",
                "alternatives": ["Roti + mixed dal + palak", "Rice + masoor dal + greens"],
            },
        ]
        dinner_variants = [
            {
                "items": f"Soft Roti / Rice + Dal + Seasonal Vegetable + {protein_snack_item}",
                "benefits": "Complete protein and micronutrients for overnight tissue repair.",
                "affordability": "₹10–15",
                "alternatives": ["Ragi-rice khichdi", "Dal-vegetable soup with rice"],
            },
            {
                "items": f"Vegetable Dal Khichdi{energy_boost} + {dairy_item}",
                "benefits": "Easy-to-digest evening protein, calcium, and complex carbohydrates.",
                "affordability": "₹9–14",
                "alternatives": ["Soft rice + moong dal + gourd curry", "Ragi roti + dal"],
            },
        ]

        b_pick = breakfast_variants[seed_offset % len(breakfast_variants)]
        l_pick = lunch_variants[seed_offset % len(lunch_variants)]
        d_pick = dinner_variants[seed_offset % len(dinner_variants)]

        daily_slots = [
            {
                "slot": {"en": "Breakfast", "hi": "सुबह का नाश्ता", "or": "ସକାଳ ଜଳଖିଆ"}[lang_code],
                "items": b_pick["items"],
                "portion": portion,
                "benefits": b_pick["benefits"],
                "affordability": b_pick["affordability"],
                "alternatives": b_pick["alternatives"],
            },
            {
                "slot": {"en": "Mid-Morning Snack", "hi": "दोपहर पूर्व नाश्ता", "or": "ମଧ୍ୟାହ୍ନ ପୂର୍ବ ଜଳଖିଆ"}[lang_code],
                "items": f"Seasonal fruit (Guava / Banana / Papaya) + {dairy_item}",
                "portion": {"en": "1/2 – 1 small fruit", "hi": "1/2 – 1 छोटा फल", "or": "1/2 – 1 ଛୋଟ ଫଳ"}[lang_code],
                "benefits": "Vitamin C, potassium, and calcium between main meals.",
                "affordability": "₹6–10",
                "alternatives": ["Steamed sweet potato cubes", "Amla / seasonal orange"],
            },
            {
                "slot": {"en": "Lunch", "hi": "दोपहर का भोजन", "or": "ମଧ୍ୟାହ୍ନ ଭୋଜନ"}[lang_code],
                "items": l_pick["items"],
                "portion": portion,
                "benefits": l_pick["benefits"],
                "affordability": l_pick["affordability"],
                "alternatives": l_pick["alternatives"],
            },
            {
                "slot": {"en": "Evening Snack", "hi": "शाम का नाश्ता", "or": "ସନ୍ଧ୍ୟା ଜଳଖିଆ"}[lang_code],
                "items": f"{nut_snack} or {protein_snack_item}",
                "portion": {"en": "1 small serving (25–35 g)", "hi": "1 छोटी मात्रा (25–35 ग्रा)", "or": "1 ଛୋଟ ପରିମାଣ (25–35 ଗ୍ରା)"}[lang_code],
                "benefits": "Dense healthy energy and protein bridge before dinner.",
                "affordability": "₹5–8",
                "alternatives": ["Roasted chana sattu drink", "Boiled sweet potato"],
            },
            {
                "slot": {"en": "Dinner", "hi": "रात का भोजन", "or": "ରାତ୍ରି ଭୋଜନ"}[lang_code],
                "items": d_pick["items"],
                "portion": portion,
                "benefits": d_pick["benefits"],
                "affordability": d_pick["affordability"],
                "alternatives": d_pick["alternatives"],
            },
        ]

    days = [
        {"en": "Monday", "hi": "सोमवार", "or": "ସୋମବାର"}[lang_code],
        {"en": "Tuesday", "hi": "मंगलवार", "or": "ମଙ୍ଗଳବାର"}[lang_code],
        {"en": "Wednesday", "hi": "बुधवार", "or": "ବୁଧବାର"}[lang_code],
        {"en": "Thursday", "hi": "गुरुवार", "or": "ଗୁରୁବାର"}[lang_code],
        {"en": "Friday", "hi": "शुक्रवार", "or": "ଶୁକ୍ରବାର"}[lang_code],
        {"en": "Saturday", "hi": "शनिवार", "or": "ଶନିବାର"}[lang_code],
        {"en": "Sunday", "hi": "रविवार", "or": "ରବିବାର"}[lang_code],
    ]
    weekly_plan = []
    if age_months < 6:
        for d in days:
            weekly_plan.append({
                "day": d,
                "breakfast": daily_slots[0]["items"],
                "lunch": daily_slots[0]["items"],
                "snack": daily_slots[0]["items"],
                "dinner": daily_slots[0]["items"],
                "est_daily_cost": "₹0 (Exclusive Breastfeeding)",
            })
    else:
        b_opts = [
            f"Ragi (Mandia) porridge{energy_boost}",
            f"Chuda (Poha) with moong & veggies{energy_boost}",
            "Ragi idli / Suji upma",
            "Wheat dalia with jaggery/milk",
        ]
        l_opts = [
            f"Rice + Moong Dal + Sajana Saaga + Lemon",
            f"Odisha Dalma + Soft Usuna Rice + Guava",
            f"Rice + Arhar Dal + Palak Saaga + Curd",
            f"Soft Khichdi + Pumpkin + Poi Saaga",
        ]
        s_opts = [
            f"{nut_snack}",
            "Banana + roasted chana sattu",
            "Boiled sweet potato (Kanda Mula)",
            f"{protein_snack_item} + seasonal fruit",
        ]
        d_opts = [
            f"Soft Roti + Dal + Pumpkin curry",
            f"Vegetable Dal Khichdi{energy_boost}",
            f"Rice + Masoor Dal + Ridge gourd + {protein_snack_item}",
            f"Ragi-rice khichdi + {dairy_item}",
        ]
        for idx, d in enumerate(days):
            shift = (idx + seed_offset) % 4
            weekly_plan.append({
                "day": d,
                "breakfast": b_opts[shift],
                "lunch": l_opts[(shift + 1) % 4],
                "snack": s_opts[(shift + 2) % 4],
                "dinner": d_opts[(shift + 3) % 4],
                "est_daily_cost": "₹32–45 / day",
            })

    return {
        "child_profile": {
            "child_id": child_id,
            "child_uid": child_uid,
            "full_name": full_name,
            "age_months": age_months,
            "gender": gender,
            "height_cm": height_cm,
            "weight_kg": weight_kg,
            "dietary_preference": dietary_preference,
            "food_allergies": food_allergies or "None reported",
        },
        "status_overview": {
            "waz": waz,
            "haz": haz,
            "whz": whz,
            "baz": baz,
            "nutrition_risk": nutrition_risk,
            "anemia_status": anemia_status,
            "hb_g_dl": hb_g_dl,
        },
        "language": lang_code,
        "focus_areas": focus_areas,
        "safety_notices": safety_notices,
        "food_recommendations": food_recommendations,
        "daily_meal_plan": daily_slots,
        "weekly_meal_plan": weekly_plan,
        "medical_disclaimer": {
            "en": "Screening & nutrition guidance only (WHO / ICMR-NIN). Not a medical diagnosis; no iron supplements or dosages are prescribed. Refer flagged children to PHC/RBSK healthcare professionals.",
            "hi": "यह केवल स्क्रीनिंग और पोषण मार्गदर्शन है (WHO / ICMR-NIN)। यह चिकित्सकीय निदान नहीं है और कोई दवा या आयरन खुराक निर्धारित नहीं की जाती।",
            "or": "ଏହା କେବଳ ସ୍କ୍ରିନିଂ ଓ ପୋଷଣ ମାର୍ଗଦର୍ଶନ (WHO / ICMR-NIN)। ଏହା ଡାକ୍ତରୀ ନିଦାନ ନୁହେଁ ଏବଂ କୌଣସି ଔଷଧ ବା ଆଇରନ ମାତ୍ରା ଦିଆଯାଏ ନାହିଁ।",
        }[lang_code],
    }
