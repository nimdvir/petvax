from business import business as b

# Each page has a title, a concise description and practical next steps.
pages = {
'/services/dog-vaccinations/': ('At-home dog vaccinations in Hell’s Kitchen',
    f'A ${b.visit} dog vaccination visit in Hell’s Kitchen, Manhattan includes the house call, a pre-vaccination assessment and one vaccine for an eligible dog.',
    [('Before the visit', 'Look for your dog’s name, the dates of previous shots and any next-due dates on the last record. If a date is missing, leave it unknown.'),
     ('Can an anxious dog be vaccinated at home?', 'A home visit can avoid a crowded waiting room. If your dog reacts to visitors, ask for a text instead of the buzzer and describe what helps. Confirm whether a home visit is suitable before booking.'),
     ('What if my dog had a reaction before?', 'Tell the veterinarian before scheduling. Ask how to share records privately so the previous reaction can be reviewed.'),
     ('How do I read DHPP or DHPPi on a record?', 'Keep the exact product name, letters and date together. Ask your veterinarian which components are documented and whether leptospirosis appears separately.'),
     ('Does daycare require Bordetella?', 'Ask for the written policy, including how early the dose is required. A combination vaccine entry alone may not answer the facility’s question.'),
     ('Other vaccine records', 'Bring any Lyme disease or canine influenza entries and ask your veterinarian which apply to your dog’s activities. Confirm specific product availability in advance.'),
     ]),
'/services/cat-vaccinations/': ('At-home cat vaccinations in Manhattan',
    f'Indoor and outdoor cats in Hell’s Kitchen can be seen at home when eligible. A ${b.visit} visit includes a pre-vaccination assessment and one vaccine for one cat.',
    [('Set up a quiet room', 'Before the doorbell rings, settle your cat in a familiar room with the door closed. Let us know where they usually hide and what helps them relax.'),
     ('Indoor cats', 'Tell the clinician about any outdoor time, boarding plans and contact with other cats. Bring any available rabies and combination vaccine records.'),
     ('Where do I find FVRCP?', 'Look under combination vaccines for FVRCP or an entry listing feline viral rhinotracheitis, calicivirus and panleukopenia. Bring the exact record, including any separate FeLV entry. Ask your veterinarian about gaps.'),
     ('More than one cat?', 'Keep each record with the right name. Tell us how many cats need a visit so we can confirm timing and the total first.')]),
'/services/rabies-vaccination/': ('Rabies records and vaccination requirements in NYC',
    'Ask a licensed veterinarian about rabies vaccination and the signed certificate your dog or cat needs. This guide does not establish availability at home.',
    [('Who signs the certificate?', 'NYC requires a veterinarian to administer or directly supervise rabies vaccination and sign the certificate. Check with your veterinary practice before planning a visit.'),
     ('Find your last certificate', 'Look for the animal’s identifying details, vaccination date and date due. If the record is missing, ask the issuing practice for a copy.'),
     ('Check the destination', 'A dog license, vaccine certificate and travel health certificate serve different purposes. Check the receiving agency’s requirements and deadline. A general visit record may not suffice.')]),
'/services/microchipping/': ('At-home pet microchipping in Manhattan',
    f'Ask about microchipping your dog or cat in {b.area}, including pricing, chip registration and follow-up.',
    [('Already chipped?', 'Check adoption papers for a microchip number and registry. If you have moved, you may only need to update your contact details.'),
     ('Before requesting a visit', 'Tell us whether your pet may already have a chip and whether you also need vaccinations. We will confirm the price before scheduling.'),
     ('After a visit', 'Keep the chip number, the registry name and the registration confirmation together. Check that the registry has a working phone number.')]),
'/pricing/': ('At-home pet vaccination prices in Manhattan',
    b.pricing,
    [(f'What is included in ${b.visit}?', f'{b.includes}. The assessment focuses on vaccination eligibility. For a comprehensive wellness exam, contact your veterinarian. {b.documentation}'),
     ('How much for two or three vaccines?', f'For one eligible pet at the same visit, two vaccines total ${b.visit+b.additional} and three total ${b.visit+2*b.additional}. Confirm what your pet needs before scheduling.'),
     ('Multiple pets or microchipping', f'Text us for a total for all your pets. {b.chip}')]),
'/about/': (f'Meet {b.person}',
    f'{b.person} is the person behind {b.name}, a house-call service for dogs and cats in {b.area}.',
    [('A familiar setting', 'The visit takes place in your home. Have your pet’s records ready, explain what has worked for your pet and ask questions about the visit.'),
     ('Who will care for my pet?', 'Ask who will attend, how the veterinarian will determine eligibility and which documents can be provided before you confirm. Veterinary technicians work under veterinary direction.'),
     ('What to expect', 'PetVax focuses on vaccinations and microchipping. For ongoing care, illness or urgent concerns, contact your regular veterinarian or an emergency animal hospital.')]),
'/service-area/': ('PetVax service area in Manhattan',
    f'PetVax serves {b.area}. We come to your home. There is no walk-in clinic.',
    [('Near Midtown West?', 'Text the nearest cross streets to check coverage. Routes depend on your location and availability. Keep apartment numbers and building codes private.'), ('Scheduling your house call', 'Text us to arrange your visit and confirm availability in your neighborhood. You can share your full address privately after scheduling.')]),
'/service-area/hells-kitchen/': ('Pet vaccination house calls in Hell’s Kitchen',
    f'PetVax NYC visits dogs and cats at home in Hell’s Kitchen. Text {b.display_phone} to check availability and plan a quiet arrival at your building.',
    [('At the front desk', 'After the appointment is confirmed, tell the concierge you are expecting a visitor. Check whether your building requires advance registration.'),
     ('At the door', 'If the buzzer startles your pet, ask for a text on arrival. Settle other pets in a separate room before opening the door.'),
     ('Walk-up or elevator?', 'Mention access restrictions when arranging a time. Share apartment and entry instructions privately after scheduling.')]),
'/contact/': ('Contact PetVax',
    f'Text {b.display_phone} about at-home vaccination or microchipping in {b.area}. Texting is our preferred way to communicate.',
    [('Checking availability', 'Tell us whether the visit is for a dog or cat, what you need and which days work for you. Wait for a reply before making arrangements.'),
     ('Requesting records', 'Ask how to verify your identity and receive records privately. Please do not send medical files or identity documents in a first message.')]),
'/privacy/': ('Privacy for visit requests',
    'Your contact information and visit preferences help PetVax respond and arrange a house call.',
    [('What to include', 'Share a contact method, pet type and preferred timing. Keep medical history, building codes, full addresses, signatures and payment details out of this form.'),
     ('How a request travels', 'The booking form identifies the provider that receives your request. PetVax uses it to respond and plan a visit. Calls and texts use your phone provider.'),
     ('Questions or corrections', 'Contact PetVax to ask about access, correction, retention or deletion. Some records may need to be retained. We may need to confirm your identity first.')]),
'/guides/puppy-vaccinations/': ('Puppy vaccinations at home in Hell’s Kitchen',
    f'Request a puppy vaccination visit at home in Hell’s Kitchen. Bring the shelter or breeder record to review previous doses. A ${b.visit} visit includes one eligible vaccine.',
    [('Make a short timeline', 'Separate dated vaccine records from a list of suggested future appointments. Mark any estimated birthday as approximate.'),
     ('Plans for the next few weeks', 'Write down puppy classes, walking routines and boarding dates. Ask the clinician which activities can start when.')]),
'/guides/kitten-vaccinations/': ('Preparing for kitten vaccinations',
    'Gather the kitten’s adoption notes, approximate age and any previous records before arranging a home visit.',
    [('New to your home', 'Share when the kitten arrived and whether other cats live with you. For littermates, keep records separate.'),
     ('Questions for the visit', 'Ask which doses have been documented, what the next appointment depends on and what to do if the adoption record is incomplete.')]),
'/guides/boarding-daycare-vaccines-nyc/': ('Before boarding or daycare in NYC',
    'Work back from your pet’s check-in date to find out what the facility needs and when.',
    [('Ask for requirements in writing', 'Check the names of required vaccines, waiting periods, record format and whether a signed document is needed. Ask specifically about Bordetella and rabies for dogs.'),
     ('Check the dates', 'Compare each requirement with your records. Give the facility time to review the paperwork before arrival. PetVax cannot guarantee admission.')]),
'/vaccination-certificates/': ('Vaccination records and certificates',
    b.documentation + ' Confirm special certificate requirements before booking.',
    [('Check the details', 'Compare the pet’s identifying information and dates with your own records. Ask the issuing practice to correct discrepancies.'),
     ('Need a PetVax record?', 'Contact us for identity verification and delivery options. Avoid putting private details in the appointment form.')])
}
faq=[
(f'What does the ${b.visit} PetVax visit cover?', b.pricing + ' ' + b.eligibility),
('Do you cover all of Manhattan?', f'No. We serve {b.area}. Text us to confirm your location.'),
('Is my appointment confirmed when I submit?', 'No. PetVax will contact you to agree on a time.'),
('Can I book for more than one pet?', 'Yes, you can request a visit for several pets. Tell us how many pets need care so we can confirm availability and cost.'),
('Can an anxious pet be vaccinated at home?', 'Yes, if the visit is suitable for your pet. Tell us how your pet reacts to visitors and whether a text instead of a doorbell would help.'),
('What if I have no records?', 'Ask the previous practice or rescue for a copy. Tell us what is missing before the visit.'),

('Can you help with boarding paperwork?', 'Send the facility’s requirements and deadline through an agreed private channel. We will confirm what is possible.'),
('When should I book for a puppy or kitten?', 'Share your pet’s age and the dates on the records. Ask the clinician to confirm the next visit.'),
('When will I receive my vaccination records?', b.documentation + ' Ask about specific certificates before you book.'),
('Does PetVax offer microchipping?', 'Yes, for eligible pets. ' + b.chip),
('Can my dog be vaccinated at home?', 'Yes, if the visit is clinically appropriate and authorized. Ask about product availability before booking.'),
('How much does an at-home dog vaccination cost in NYC?', f'With {b.name}, one vaccine costs ${b.visit} including the house call and pre-vaccination assessment. Two vaccines for the same dog at one visit total ${b.visit+b.additional} and three total ${b.visit+2*b.additional}. If you can travel, some clinics charge less for the vaccine alone.'),
('Can I request a home visit for an indoor cat?', 'Yes. Tell us about your cat’s records and any boarding plans so eligibility can be reviewed.'),
('How do I schedule a house call?', f'Text {b.display_phone} or use our online request form. Wait for PetVax to confirm your date and total.'),
('Are tags included?', 'Check with PetVax about tags and the specific documentation you need before confirming.'),
('How do I register a microchip?', 'Ask which registry applies to your chip and confirm who will submit the registration.'),
('How do I plan my pet’s next visit?', 'Check the veterinarian’s confirmed due date on the record and set a reminder. If the date is missing or two records disagree, ask the issuing practice to clarify before booking.'),
('Can I reschedule?', 'Contact PetVax as soon as plans change. Ask about the cancellation terms before confirming.'),
('Is PetVax a clinic or a mobile service?', f'PetVax is a mobile service. We travel to homes in {b.area}. There is no walk-in clinic.'),
('Can you handle emergencies?', 'No. For urgent care, call an emergency veterinary hospital now. Do not wait for a form response.')]

pages['/guides/adult-boosters/'] = (
    'Planning boosters for adult dogs and cats',
    'Start with the latest dated record for each pet. Ask your veterinarian to confirm what is due before scheduling a booster at home.',
    [('Which date matters?', 'Separate the date a vaccine was given from the reminder date. If two records disagree, check with the practice that gave the dose. Keep any signed certificates.'),
     ('What has changed since the last visit?', 'Note new boarding, grooming, travel or outdoor plans. Ask which requirements apply, whether the facility accepts emailed records and how much time to allow.'),
     ('Can several pets be seen together?', 'Request a visit for the whole household. Keep records separate and check each pet’s eligibility, timing and total cost before confirming.')])
pages['/partners/'] = (
    'Pet vaccination resources for Hell’s Kitchen neighbors',
    'Share a local house-call option with a resident, client or new adopter. Choose a message below and let the pet owner contact PetVax NYC directly.',
    [('What can I share?', 'Copy a short message for a resident guide, client email or community newsletter. Please ask before using photos or describing a formal partnership.'),
     ('How do we protect client privacy?', 'Let each owner arrange their visit privately. Leave names, apartment numbers, building codes and health records out of introductions.'),
     ('Have a community question?', 'Text PetVax about your audience or publication. For boarding and daycare, give owners your requirements and deadlines in writing.')])

# Public audience labels only. Never generate a personal tracking code.
partner_messages = {
    'residents': ('Buildings and property managers', '/service-area/hells-kitchen/',
                  'Prefer a quiet arrival? Ask for a text instead of the buzzer and arrange access with your front desk.'),
    'petcare': ('Walkers, sitters, groomers and pet shops', '/pricing/',
                'Does a busy waiting room make your pet nervous? Ask whether a home visit is a good fit.'),
    'daycare': ('Daycare and boarding teams', '/guides/boarding-daycare-vaccines-nyc/',
                'Before check-in, ask your facility for its vaccine list, waiting periods and paperwork requirements.'),
    'adoption': ('Rescues and community groups', '/vaccination-certificates/',
                 'Bringing home a new pet? Keep the adoption records and ask your veterinarian what is due next.'),
    'newsletter': ('Neighborhood newsletters', '/',
                   'Have a dog or cat in Hell’s Kitchen? You can request a vaccination visit without a trip across town.'),
}

# The incentive, its page, FAQ, share text and intake field are built together or omitted.
if b.referral_enabled:
    referral = (f'Refer a friend to {b.name} and receive a ${b.referral_credit} credit toward a '
                'future appointment after your friend completes an eligible paid visit.')
    faq.append(('How does the neighborhood referral program work?', referral))
    pages['/referrals/'] = ('Good Neighbors, Happy Pets', referral, [
        ('How do I refer someone?', 'Ask for your referral code and share it privately. Your friend can give PetVax the code privately when requesting a visit. Regular pricing applies.'),
        ('When is a credit available?', 'PetVax checks eligibility and payment before confirming any credit. No self-referrals, duplicate credits for the same customer or combining offers.'),
        ('Do I need to leave a review?', 'No. Feedback is independent of referrals.')])
