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
]
