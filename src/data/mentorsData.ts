export type MentorTone = 'default' | 'blue' | 'orange'

export interface Mentor {
  id: string
  initials: string
  name: string
  role: string
  summary: string
  format: string
  availability: string
  session: string
  tone: MentorTone
}

export const mentors: Mentor[] = []

export const mentorById = (id: string | null | undefined): Mentor | undefined =>
  mentors.find((mentor) => mentor.id === id)

export interface FeaturedMentor {
  id: string
  name: string
  title: string
  message: string
  image: string
  imageAlt: string
  imagePosition?: string
}

export const featuredMentors: FeaturedMentor[] = [
  {
    id: 'muhammad-abbas',
    name: 'Muhammad Abbas',
    title: 'Founder & CEO | Digital Ecosystem Builder | Technology & Workforce Development Leader',
    message:
      'Muhammad Abbas is the Founder and CEO of GFix Digital, a growing digital ecosystem dedicated to empowering businesses, students, and professionals through technology, innovation, and practical skill development.',
    image: 'https://ik.imagekit.io/9ajcnnodl/gfix-digital/team/1779988571199_cropped_image.jpg',
    imageAlt: 'Portrait of Muhammad Abbas',
  },
  {
    id: 'rafi-ullah',
    name: 'Rafi Ullah',
    title: 'Youth Leadership & Community Development',
    message:
      'Rafi Ullah is a Law and Shariah graduate and a passionate social activist, youth leader, and community development professional from Swat. He also serves as Chairperson of Ma’ana Brand Activators (MBA) and works in event management and youth focused initiatives, supporting opportunities for meaningful participation, leadership, and positive community impact.',
    image: 'https://ik.imagekit.io/9ajcnnodl/gfix-digital/team/1789149670923_cropped_image.jpg?updatedAt=1789149672291',
    imageAlt: 'Portrait of Rafi Ullah',
  },
  {
    id: 'syed-salman-nasir',
    name: 'Syed Salman Nasir',
    title: 'Public Speaking & Leadership Mentor',
    message:
      'Syed Salman Nasir is a youth leader, educator, mentor, and public speaker committed to mentorship, career development, and community driven impact. He has led initiatives in climate resilience, adaptive leadership, peace and interfaith harmony, social cohesion, and civic engagement.',
    image: 'https://ik.imagekit.io/9ajcnnodl/gfix-digital/team/1784484193798_cropped_image.jpg?updatedAt=1784484195070',
    imageAlt: 'Portrait of Syed Salman Nasir',
  },
  {
    id: 'saad-khan',
    name: 'Saad Khan',
    title: 'Life Skills, Soft Skills & Youth Development Mentor',
    message:
      'Saad Khan is the Managing Director of MEPA and Founder of MP Brand & MP Network, with 5+ years of experience in English language, life skills, and soft skills training. As a young entrepreneur and youth leader, he is passionate about education, leadership, entrepreneurship, communication, and community development.',
    image: 'https://ik.imagekit.io/9ajcnnodl/gfix-digital/team/1789403599364_cropped_image.jpg?updatedAt=1789403601264',
    imageAlt: 'Portrait of Saad Khan',
  },
  {
    id: 'asif-javid',
    name: 'Asif Javid',
    title: 'Youth Leadership & Climate Action',
    message:
      'Asif Javid is the Executive Director of Enlightened Youth Collective, a SUSI Alumnus (UMass Amherst ’19), Salmanti Fellow ’21, and Peace Fellowship, UoP ’21 and Akhuwat Parwaaz Fellow ’23. He is a Climate Change Activist and CDR at S&P Global Pakistan, with a strong focus on youth leadership, community engagement, and creating meaningful connections through collaboration and networking.',
    image: 'https://ik.imagekit.io/9ajcnnodl/gfix-digital/team/1789843633183_cropped_image.jpg',
    imageAlt: 'Portrait of Asif Javid',
  },
  {
    id: 'Saad-Khan',
    name: 'Saad Khan',
    title: 'Youth Leader & Social Entrepreneur',
    message:
      'Saad Khan is a young leader, social entrepreneur, singer, and MPhil Biotechnology scholar from Mingora, Swat, serving as Founder & President of Youth of Swat, head of the Lihaaz welfare initiative, and inaugural President of the University of Swat Music Society. Having contested the PK-06 election as the youngest candidate of kpk in 2024 General Elections Pakistan, he brings hands-on experience in civic mobilization, public speaking, youth summits, and community food-ration relief. Recognized as a well known local voice and singer in Swat, he blends grassroots leadership, arts, media storytelling, and practical execution while managing multiple local ventures including Mehfil e Yaran, Yaraan Waterpark, and Rahim Jewellers.',
    image: 'https://ik.imagekit.io/DYOSWAT/dyo-swat/uploads/Saad-Khan.jpeg',
    imageAlt: 'Portrait of Saad Khan',
  },
  {
    id: 'roshni-hadi',
    name: 'Roshni Hadi',
    title: 'Climate Activist & Sustainable Development Leader',
    message:
      'Roshni Hadi, born in Swat and based in Islamabad, is a climate activist, youth leader, and founder working for a sustainable Pakistan. A Political Science graduate from IIUI (CGPA 3.87), she is Founder & CEO of the Roshni Foundation for Sustainable Development and Executive Director of Green Horizon Tech, with research experience at the Native Youth Club for Climate Change, Institute of Regional Studies, and ISPR, and two publications to her credit. She holds leadership roles with Global Shapers Rawalpindi, Progressive Climate Foundation, and Pakistan Red Crescent Society, has spoken at 12 locations across Pakistan, and has received the Best Activism Award and Sinf-e-Aahan (Iron Lady) Award.',
    image: 'https://ik.imagekit.io/DYOSWAT/dyo-swat/uploads/Roshni-Hadi.jpeg',
    imageAlt: 'Portrait of Roshni Hadi',
  },
   {
    id: 'azaz-ul-haq',
    name: 'Azaz Ul Haq',
    title: 'Advocate, Journalist & Digital Skills Educator',
    message:
      'Azaz Ul Haq is a young legal professional, journalist, digital creator, graphic designer, and IT trainer. He holds a BS LLB (Law & Sharia) degree from the University of Swat and is practicing as an Advocate at the District Courts Swat. He has been associated with journalism since 2017 and has worked with several national and regional media organizations. He has also served as Office Secretary of Pakistan Journalists Association (PJA), Khyber Pakhtunkhwa, and General Secretary of Barikot Press Club. Currently, he works as a Digital Skills Trainer with District Youth Affairs Swat, providing training in graphic designing, video editing, computer skills, and freelancing. His mission is to empower young people through education, law, journalism, and modern technology.',
    image: 'https://ik.imagekit.io/DYOSWAT/dyo-swat/uploads/Azaz-Ul-Haq.jpeg',
    imageAlt: 'Portrait of Azaz Ul Haq',
  },
]
