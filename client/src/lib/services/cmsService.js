import { api } from '../api'

export async function fetchHomeContent() {
  const response = await api.get('/home')
  const data = response.data.data || {}
  return {
    ...data,
    banners: (data.banners || []).map((banner) => ({
      ...banner,
      image: banner.image || banner.imageUrl,
      link: banner.link || banner.linkUrl,
      order: banner.order ?? banner.sortOrder,
    })),
    sections: (data.sections || []).map((section) => ({
      ...section,
      order: section.order ?? section.sortOrder,
    })),
    testimonials: data.testimonials || [],
  }
}

export async function fetchBanners() {
  const response = await api.get('/banners')
  return response.data.data.banners || []
}

export async function fetchFaqs() {
  const response = await api.get('/faqs')
  return (response.data.data.faqs || []).map((faq) => ({
    ...faq,
    q: faq.q || faq.question,
    a: faq.a || faq.answer,
    order: faq.order ?? faq.sortOrder,
  }))
}

export async function fetchCmsPage(slug) {
  const response = await api.get(`/pages/${slug}`)
  return response.data.data.page
}
