begin;

insert into public.media_assets (
  id, imagekit_file_id, imagekit_path, url, file_name, mime_type,
  width, height, alt_text, caption, credit, status
)
values
  (
    '10000000-0000-4000-8000-000000000008', 'seed-leader-muhammad-abbas',
    '/gfix-digital/team/1779988571199_cropped_image.jpg',
    'https://ik.imagekit.io/9ajcnnodl/gfix-digital/team/1779988571199_cropped_image.jpg',
    'Muhammad Abbas — portrait', 'image/jpeg', null, null,
    'Portrait of Muhammad Abbas', 'Leader spotlight portrait', 'GFix Digital', 'published'
  ),
  (
    '10000000-0000-4000-8000-000000000009', 'seed-leader-rafi-ullah',
    '/gfix-digital/team/1789149670923_cropped_image.jpg',
    'https://ik.imagekit.io/9ajcnnodl/gfix-digital/team/1789149670923_cropped_image.jpg?updatedAt=1789149672291',
    'Rafi Ullah — portrait', 'image/jpeg', null, null,
    'Portrait of Rafi Ullah', 'Leader spotlight portrait', 'GFix Digital', 'published'
  ),
  (
    '10000000-0000-4000-8000-000000000010', 'seed-leader-syed-salman-nasir',
    '/gfix-digital/team/1784484193798_cropped_image.jpg',
    'https://ik.imagekit.io/9ajcnnodl/gfix-digital/team/1784484193798_cropped_image.jpg?updatedAt=1784484195070',
    'Syed Salman Nasir — portrait', 'image/jpeg', null, null,
    'Portrait of Syed Salman Nasir', 'Leader spotlight portrait', 'GFix Digital', 'published'
  ),
  (
    '10000000-0000-4000-8000-000000000011', 'seed-leader-saad-khan-mentor',
    '/gfix-digital/team/1789403599364_cropped_image.jpg',
    'https://ik.imagekit.io/9ajcnnodl/gfix-digital/team/1789403599364_cropped_image.jpg?updatedAt=1789403601264',
    'Saad Khan — portrait', 'image/jpeg', null, null,
    'Portrait of Saad Khan', 'Leader spotlight portrait', 'GFix Digital', 'published'
  ),
  (
    '10000000-0000-4000-8000-000000000012', 'seed-leader-asif-javid',
    '/gfix-digital/team/1789843633183_cropped_image.jpg',
    'https://ik.imagekit.io/9ajcnnodl/gfix-digital/team/1789843633183_cropped_image.jpg',
    'Asif Javid — portrait', 'image/jpeg', null, null,
    'Portrait of Asif Javid', 'Leader spotlight portrait', 'GFix Digital', 'published'
  ),
  (
    '10000000-0000-4000-8000-000000000013', 'seed-leader-saad-khan-youth-leader',
    '/dyo-swat/uploads/Saad-Khan.jpeg',
    'https://ik.imagekit.io/DYOSWAT/dyo-swat/uploads/Saad-Khan.jpeg',
    'Saad Khan — portrait', 'image/jpeg', null, null,
    'Portrait of Saad Khan', 'Leader spotlight portrait', 'DYO Swat', 'published'
  ),
  (
    '10000000-0000-4000-8000-000000000014', 'seed-leader-roshni-hadi',
    '/dyo-swat/uploads/Roshni-Hadi.jpeg',
    'https://ik.imagekit.io/DYOSWAT/dyo-swat/uploads/Roshni-Hadi.jpeg',
    'Roshni Hadi — portrait', 'image/jpeg', null, null,
    'Portrait of Roshni Hadi', 'Leader spotlight portrait', 'DYO Swat', 'published'
  ),
  (
    '10000000-0000-4000-8000-000000000015', 'seed-leader-azaz-ul-haq',
    '/dyo-swat/uploads/Azaz-Ul-Haq.jpeg',
    'https://ik.imagekit.io/DYOSWAT/dyo-swat/uploads/Azaz-Ul-Haq.jpeg',
    'Azaz Ul Haq — portrait', 'image/jpeg', null, null,
    'Portrait of Azaz Ul Haq', 'Leader spotlight portrait', 'DYO Swat', 'published'
  )
on conflict (imagekit_file_id) do update set
  imagekit_path = excluded.imagekit_path,
  url = excluded.url,
  file_name = excluded.file_name,
  mime_type = excluded.mime_type,
  width = excluded.width,
  height = excluded.height,
  alt_text = excluded.alt_text,
  caption = excluded.caption,
  credit = excluded.credit,
  status = excluded.status,
  updated_at = timezone('utc', now());

insert into public.mentors (
  id, slug, name, title, biography, expertise,
  portrait_media_id, publication_status, display_order
)
values
  (
    '30000000-0000-4000-8000-000000000001', 'muhammad-abbas', 'Muhammad Abbas',
    'Founder & CEO | Digital Ecosystem Builder | Technology & Workforce Development Leader',
    'Muhammad Abbas is the Founder and CEO of GFix Digital, a growing digital ecosystem dedicated to empowering businesses, students, and professionals through technology, innovation, and practical skill development.',
    '{}',
    (select id from public.media_assets where imagekit_file_id = 'seed-leader-muhammad-abbas'),
    'published', 0
  ),
  (
    '30000000-0000-4000-8000-000000000002', 'rafi-ullah', 'Rafi Ullah',
    'Youth Leadership & Community Development',
    'Rafi Ullah is a Law and Shariah graduate and a passionate social activist, youth leader, and community development professional from Swat. He also serves as Chairperson of Ma’ana Brand Activators (MBA) and works in event management and youth focused initiatives, supporting opportunities for meaningful participation, leadership, and positive community impact.',
    '{}',
    (select id from public.media_assets where imagekit_file_id = 'seed-leader-rafi-ullah'),
    'published', 1
  ),
  (
    '30000000-0000-4000-8000-000000000003', 'syed-salman-nasir', 'Syed Salman Nasir',
    'Public Speaking & Leadership Mentor',
    'Syed Salman Nasir is a youth leader, educator, mentor, and public speaker committed to mentorship, career development, and community driven impact. He has led initiatives in climate resilience, adaptive leadership, peace and interfaith harmony, social cohesion, and civic engagement.',
    '{}',
    (select id from public.media_assets where imagekit_file_id = 'seed-leader-syed-salman-nasir'),
    'published', 2
  ),
  (
    '30000000-0000-4000-8000-000000000004', 'saad-khan', 'Saad Khan',
    'Life Skills, Soft Skills & Youth Development Mentor',
    'Saad Khan is the Managing Director of MEPA and Founder of MP Brand & MP Network, with 5+ years of experience in English language, life skills, and soft skills training. As a young entrepreneur and youth leader, he is passionate about education, leadership, entrepreneurship, communication, and community development.',
    '{}',
    (select id from public.media_assets where imagekit_file_id = 'seed-leader-saad-khan-mentor'),
    'published', 3
  ),
  (
    '30000000-0000-4000-8000-000000000005', 'asif-javid', 'Asif Javid',
    'Youth Leadership & Climate Action',
    'Asif Javid is the Executive Director of Enlightened Youth Collective, a SUSI Alumnus (UMass Amherst ’19), Salamti Fellow ’21, and Peace Fellowship, UoP ’21 and Akhuwat Parwaaz Fellow ’23. He is a Climate Change Activist and CDR at S&P Global Pakistan, with a strong focus on youth leadership, community engagement, and creating meaningful connections through collaboration and networking.',
    '{}',
    (select id from public.media_assets where imagekit_file_id = 'seed-leader-asif-javid'),
    'published', 4
  ),
  (
    '30000000-0000-4000-8000-000000000006', 'saad-khan-youth-leader', 'Saad Khan',
    'Youth Leader & Social Entrepreneur',
    'Saad Khan is a young leader, social entrepreneur, singer, and MPhil Biotechnology scholar from Mingora, Swat, serving as Founder & President of Youth of Swat, head of the Lihaaz welfare initiative, and inaugural President of the University of Swat Music Society. Having contested the PK-06 election as the youngest candidate of kpk in 2024 General Elections Pakistan, he brings hands-on experience in civic mobilization, public speaking, youth summits, and community food-ration relief. Recognized as a well known local voice and singer in Swat, he blends grassroots leadership, arts, media storytelling, and practical execution while managing multiple local ventures including Mehfil e Yaran, Yaraan Waterpark, and Rahim Jewellers.',
    '{}',
    (select id from public.media_assets where imagekit_file_id = 'seed-leader-saad-khan-youth-leader'),
    'published', 5
  ),
  (
    '30000000-0000-4000-8000-000000000007', 'roshni-hadi', 'Roshni Hadi',
    'Climate Activist & Sustainable Development Leader',
    'Roshni Hadi, born in Swat and based in Islamabad, is a climate activist, youth leader, and founder working for a sustainable Pakistan. A Political Science graduate from IIUI (CGPA 3.87), she is Founder & CEO of the Roshni Foundation for Sustainable Development and Executive Director of Green Horizon Tech, with research experience at the Native Youth Club for Climate Change, Institute of Regional Studies, and ISPR, and two publications to her credit. She holds leadership roles with Global Shapers Rawalpindi, Progressive Climate Foundation, and Pakistan Red Crescent Society, has spoken at 12 locations across Pakistan, and has received the Best Activism Award and Sinf-e-Aahan (Iron Lady) Award.',
    '{}',
    (select id from public.media_assets where imagekit_file_id = 'seed-leader-roshni-hadi'),
    'published', 6
  ),
  (
    '30000000-0000-4000-8000-000000000008', 'azaz-ul-haq', 'Azaz Ul Haq',
    'Advocate, Journalist & Digital Skills Educator',
    'Azaz Ul Haq is a young legal professional, journalist, digital creator, graphic designer, and IT trainer. He holds a BS LLB (Law & Sharia) degree from the University of Swat and is practicing as an Advocate at the District Courts Swat. He has been associated with journalism since 2017 and has worked with several national and regional media organizations. He has also served as Office Secretary of Pakistan Journalists Association (PJA), Khyber Pakhtunkhwa, and General Secretary of Barikot Press Club. Currently, he works as a Digital Skills Trainer with District Youth Affairs Swat, providing training in graphic designing, video editing, computer skills, and freelancing. His mission is to empower young people through education, law, journalism, and modern technology.',
    '{}',
    (select id from public.media_assets where imagekit_file_id = 'seed-leader-azaz-ul-haq'),
    'published', 7
  )
on conflict (slug) do nothing;

commit;
